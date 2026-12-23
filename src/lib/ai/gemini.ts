import "server-only";
import {
  type AiExtractionMode,
  type AiLogStatus,
  type AllowedAiMimeType,
  type CotacaoPrintData,
  type NotaFiscalData,
  type ReceitaData,
  type RotuloVdData,
  extractionSchemasByMode,
} from "./schemas";

export type ExtractedDataByMode = {
  COTACAO_PRINT: CotacaoPrintData;
  NOTA_FISCAL: NotaFiscalData;
  ROTULO_VD: RotuloVdData;
  RECEITA: ReceitaData;
};

export class AiExtractionError extends Error {
  readonly code: Exclude<AiLogStatus, "OK"> | "NOT_CONFIGURED" | "BAD_REQUEST";
  readonly httpStatus: number;

  constructor(
    code: Exclude<AiLogStatus, "OK"> | "NOT_CONFIGURED" | "BAD_REQUEST",
    httpStatus: number,
    message: string
  ) {
    super(message);
    this.name = "AiExtractionError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

const PROMPTS_BY_MODE: Record<AiExtractionMode, string> = {
  COTACAO_PRINT: `Analise esta imagem/documento de cotação de medicamento, vitamina ou suplemento.
Retorne EXCLUSIVAMENTE um JSON válido com os campos:
- store_name: uma de "PAGUE_MENOS", "DROGASIL", "AMAZON", "MERCADO_LIVRE", "IHERB" ou "OUTRA"
- product_name: string (nome do produto)
- brand: string ou null
- presentation_text: string ou null (ex: "Caixa com 30 comprimidos")
- dose_count: number ou null (quantidade total de doses/unidades na embalagem)
- dose_unit: string ou null (ex: "comprimido", "capsula", "gota", "ml")
- price_brl: number (preço em reais)
- freight_brl: number ou null (frete visível em reais, 0 se frete grátis)
- currency_original: string (ex: "BRL", "USD")
- confidence: "ALTA", "MEDIA" ou "BAIXA"
- warnings: array de strings em português alertando sobre valores estimados, cortados ou ilegíveis.`,

  NOTA_FISCAL: `Analise esta foto ou PDF de nota fiscal / cupom de farmácia ou loja.
Retorne EXCLUSIVAMENTE um JSON válido com os campos:
- store_name: string (nome da loja/farmácia)
- purchase_date: string YYYY-MM-DD ou null
- items: array com ao menos 1 objeto contendo:
  - product_name: string
  - quantity: number (padrão 1)
  - unit_price_brl: number ou null
  - total_price_brl: number
  - lot_code: string ou null (se visível)
  - expiry_date: string YYYY-MM-DD ou null (se visível)
- total_brl: number ou null
- confidence: "ALTA", "MEDIA" ou "BAIXA"
- warnings: array de strings em português alertando sobre itens ilegíveis ou datas/lotes ausentes.`,

  ROTULO_VD: `Analise esta imagem de tabela nutricional / rótulo de vitamina ou suplemento.
Retorne EXCLUSIVAMENTE um JSON válido com os campos:
- serving_size_text: string ou null (ex: "1 cápsula (0,5g)")
- servings_per_container: number ou null (porções por embalagem)
- nutrients: array com ao menos 1 objeto contendo:
  - nutrient_name: string (nome do nutriente, ex: "Vitamina D3", "Magnésio")
  - amount: number ou null (quantidade numérica por porção)
  - unit: string ou null (preferencialmente "UI", "mcg", "mg" ou "g")
  - vd_percent: number ou null (percentual de %VD)
- confidence: "ALTA", "MEDIA" ou "BAIXA"
- warnings: array de strings em português sobre campos ambíguos ou pouco legíveis.`,

  RECEITA: `Analise esta imagem ou PDF de receita médica.
Retorne EXCLUSIVAMENTE um JSON válido com os campos:
- doctor_name: string ou null
- crm: string ou null (ex: "CRM-SP 123456")
- issued_at: string YYYY-MM-DD ou null
- valid_until: string YYYY-MM-DD ou null
- medications: array de objetos contendo:
  - name: string
  - dosage: string ou null
  - posology_text: string ou null
- confidence: "ALTA", "MEDIA" ou "BAIXA"
- warnings: array de strings em português sobre caligrafia difícil ou campos ausentes.`,
};

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export interface CallGeminiParams<M extends AiExtractionMode> {
  mode: M;
  buffer: Buffer;
  mimeType: AllowedAiMimeType;
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function extractWithGemini<M extends AiExtractionMode>({
  mode,
  buffer,
  mimeType,
  apiKey,
  model,
  fetchImpl = fetch,
  timeoutMs = 30_000,
}: CallGeminiParams<M>): Promise<ExtractedDataByMode[M]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const body = {
    contents: [
      {
        parts: [
          { text: PROMPTS_BY_MODE[mode] },
          {
            inline_data: {
              mime_type: mimeType,
              data: buffer.toString("base64"),
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  };

  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AiExtractionError(
        "TIMEOUT",
        504,
        "Tempo limite de 30s excedido ao consultar a Gemini API."
      );
    }
    throw new AiExtractionError(
      "ERROR",
      502,
      "Falha de rede ao comunicar com a Gemini API."
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    throw new AiExtractionError(
      "RATE_LIMIT",
      429,
      "Limite de cota da Gemini API atingido. Aguarde instantes ou preencha manualmente."
    );
  }

  if (!response.ok) {
    throw new AiExtractionError(
      "ERROR",
      502,
      `Gemini API retornou status ${response.status}.`
    );
  }

  let rawText: string | undefined;
  try {
    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };
    rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  } catch {
    throw new AiExtractionError(
      "INVALID_OUTPUT",
      422,
      "Resposta da Gemini API não pôde ser interpretada."
    );
  }

  if (!rawText || typeof rawText !== "string") {
    throw new AiExtractionError(
      "INVALID_OUTPUT",
      422,
      "A IA não retornou conteúdo estruturado para este arquivo."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripMarkdownFences(rawText));
  } catch {
    throw new AiExtractionError(
      "INVALID_OUTPUT",
      422,
      "A IA retornou JSON inválido. Tente uma imagem mais nítida ou preencha manualmente."
    );
  }

  const schema = extractionSchemasByMode[mode];
  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AiExtractionError(
      "INVALID_OUTPUT",
      422,
      "A IA retornou campos incompletos para este tipo de documento. Revise manualmente."
    );
  }

  return validated.data as ExtractedDataByMode[M];
}
