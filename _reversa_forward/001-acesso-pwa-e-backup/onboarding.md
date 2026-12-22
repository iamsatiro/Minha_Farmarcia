# Onboarding: Testando `001-acesso-pwa-e-backup`

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/001-acesso-pwa-e-backup/roadmap.md`

Este guia mostra como subir, testar e validar pela primeira vez a base operacional do **Minha Farmácia** (localmente ou em Docker/UmbrelOS).

## 1. Pré-requisitos

- Node.js `>= 22` e npm `>= 10` (para execução local e testes).
- Docker + Docker Compose (para validação de contêiner/UmbrelOS).

## 2. Configuração de ambiente (`.env`)

Copie `.env.example` para `.env` e preencha os valores (nunca commite o `.env`):

```env
APP_PASSWORD=troque-por-uma-senha-forte
SESSION_SECRET=gere-com-openssl-rand-hex-32
COOKIE_SECURE=false
SESSION_MAX_AGE_DAYS=30
TRUST_PROXY=false
DATABASE_URL=file:./data/minha-farmacia.db
UPLOADS_DIR=./uploads
INGEST_API_TOKEN=
TZ=America/Sao_Paulo
```

> Em produção no UmbrelOS atrás de proxy HTTPS (Tailscale Serve / Caddy), defina `COOKIE_SECURE=true` e `TRUST_PROXY=true`. Em acesso direto por HTTP na LAN, mantenha `COOKIE_SECURE=false`.

## 3. Execução local (desenvolvimento)

```bash
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Para executar a suíte de testes unitários e o build de produção:

```bash
npm test
npm run build
```

## 4. Execução via Docker / UmbrelOS

```bash
docker compose up --build -d
docker compose logs -f minha-farmacia
```

Verifique se os volumes `./data` e `./uploads` foram criados com permissão de escrita e se `/api/health` responde `200 OK`:

```bash
curl -i http://localhost:3000/api/health
```

Saída esperada:

```json
{"status":"ok","db":"connected","version":"0.1.0"}
```

## 5. Roteiro de verificação manual (RF-01 a RF-10)

1. **Bloqueio sem sessão (RF-01):**
   - `curl -i http://localhost:3000/api/config` → deve retornar `HTTP 401`.
   - Abrir `http://localhost:3000/` no navegador sem cookie → deve redirecionar para `/login`.
2. **Falha e bloqueio por força bruta (RF-01 / RN-02):**
   - Enviar `5` vezes senha errada em `/login` → a partir da 5ª falha em `15 min`, resposta deve ser `HTTP 429` com cabeçalho `Retry-After`.
3. **Login válido e cookie (RF-02):**
   - Autenticar com `APP_PASSWORD` correta (em IP não bloqueado ou após reiniciar em dev).
   - Confirmar no DevTools (Application → Cookies) que `mf_session` tem `HttpOnly`, `SameSite=Lax`, expiração de `30 dias` e respeita `COOKIE_SECURE`.
4. **Guia inicial vazio (RF-09):**
   - Acessar `/` e confirmar exibição do guia compacto de `3 passos` enquanto não há itens cadastrados.
5. **Tema claro / escuro / sistema sem flash (RF-05):**
   - Alternar para **Escuro**, recarregar a página (`F5`) e verificar que o fundo escuro aparece imediatamente sem flash branco.
6. **PWA instalável e aviso offline (RF-04):**
   - Verificar no DevTools → Application → Manifest que ícones `192x192` e `512x512` carregam sem erros e o Service Worker está registrado em `/sw.js`.
   - Ativar modo *Offline* no DevTools → confirmar exibição do banner de modo somente leitura.
7. **Configurações globais (RF-09):**
   - Abrir `/configuracoes`, salvar CEP `01001000`, janelas `30 / 60 / 90` dias e tolerância `5`, recarregar e confirmar persistência.
   - Testar envio inválido (ex.: CEP `123` ou `critical >= warning`) → deve exibir erro HTTP `400`.
8. **Backup JSON, CSV e ZIP separado (RF-07):**
   - Acionar download **Backup JSON** → conferir `Content-Disposition: attachment` e presença de `app_config`.
   - Acionar download **CSV (`app_config`)** → conferir separador `;`, codificação UTF-8 e cabeçalhos corretos.
   - Acionar download **ZIP de Anexos** → conferir download de ZIP válido (vazio com `X-Backup-Files-Count: 0` se ainda não houver anexos em `/app/uploads`).
9. **Logout (RF-03):**
   - Clicar em **Sair** → redireciona para `/login` e `GET /api/config` volta a retornar `HTTP 401`.
10. **Token opcional de ingestão (RF-10):**
    - Se `INGEST_API_TOKEN` estiver definido no `.env`, confirmar que `Authorization: Bearer <token>` retorna `401` em `/api/config` e `/api/backup/export`, e é aceito apenas em `/api/ingest/*`.
11. **Persistência após restart (RF-06):**
    - Executar `docker compose restart`, reconectar e confirmar que o CEP salvo em `/configuracoes` permanece intacto.
