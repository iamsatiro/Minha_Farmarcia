# Brief inicial, /reversa-new

> Selo 🟡 PLANEJADO. Documento de entrada do time Code New Project Agents.

**Data:** 2026-12-22T02:02:37.817Z
**Usuário:** Ítalo

## Ideia original
Quero construir o "Minha Farmácia", um aplicativo web PWA self-hosted (Docker/UmbrelOS, Next.js + TypeScript + SQLite/Prisma, tema claro/escuro) para gestão familiar multi-perfil (Eu, Esposa, Filho, Pet e Uso Geral) de medicamentos, vitaminas e suplementos. O sistema deve controlar estoque por lote e validade (FEFO com alertas visuais), estoque mínimo, baixa automática diária conforme posologia (contínuo, por dias ou ciclos), upload de receitas médicas (PDF/imagem) e link direto da bula na Anvisa. No núcleo financeiro e de economia, deve armazenar histórico imutável de preço por dose e valor médio pago em lojas como Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb (com entrada manual na V1 e base pronta para scraping), comparar genéricos/similares contra o medicamento referência, oferecer um motor de combinação de dosagens alternativas (automático por margem de tolerância + combinações pré-aprovadas, como substituir 188mcg por 150mcg + 37,5mcg), simular a "Compra do Mês" (loja única vs. dividida considerando frete e retirada por CEP) e comparar vitaminas por %VD. Também deve integrar com a Gemini API (extração via prints/notas/rótulos) e registrar decisões de compra para aprendizado contínuo (ajuste de consumo real e sinalização de melhor momento de compra).

---
Gerado por /reversa-new em 2026-12-22T02:02:37.817Z
