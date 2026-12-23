# Regression Watch: 001-acesso-pwa-e-backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Nota greenfield: ainda não existem regras 🟢 extraídas de código legado. O watch principal permanece vazio; os RFs implementados ficam em **Observações** sem peso de regressão até futura extração `/reversa`.

## Watch principal (regras 🟢)

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|

## Observações (itens 🟡 greenfield implementados)

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|
| W001 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-01) | Rotas protegidas redirecionam para `/login` e `/api/*` retorna HTTP `401` sem sessão válida | presença | Acesso sem cookie retornando HTTP `200` em `/configuracoes` ou `/api/config` |
| W002 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-02) | Cookie `mf_session` `HttpOnly`, `SameSite=Lax`, assinatura HMAC-SHA256 e `Secure` controlado por `COOKIE_SECURE` | presença | Cookie sem `HttpOnly`/`SameSite` ou divergente de `COOKIE_SECURE` |
| W003 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-03) | Logout invalida cookie `mf_session` e redireciona para `/login` | presença | Acesso subsequente após `POST /api/auth/logout` ainda autenticado |
| W004 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-04) | Manifesto PWA com ícones `192x192` e `512x512` e `sw.js` sem cache de `/api/*` | presença | Erro de manifest, ícones ausentes ou `/api/*` cacheado pelo service worker |
| W005 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-05) | Alternância de tema claro/escuro/sistema sem flash no reload | presença | Script inline removido ou perda da classe `.dark` na primeira renderização |
| W006 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-06) | Persistência local em `/app/data` e `/app/uploads` com migrações automáticas | presença | Perda de dados em restart ou `DATABASE_URL` apontando para diretório errado |
| W007 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-07) | Exportação JSON, CSV (`;` UTF-8 com neutralização de fórmulas) e ZIP streaming separado de uploads | presença | Entidade ausente em `BACKUP_ENTITIES` ou symlink escapando de `UPLOADS_DIR` |
| W008 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-08) | `GET /api/health` retorna `200` com DB conectado ou `503` em falha, sem segredos | presença | Healthcheck exigindo autenticação ou vazando variáveis de ambiente |
| W009 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-09) | Configurações globais (CEP `8` dígitos, `30/60/90` dias, `±5%`) e guia inicial de `3` passos | presença | Validação permitindo `critical >= warning` ou perda de defaults |
| W010 | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` (RF-10) | Token opcional `INGEST_API_TOKEN` aceito apenas em `/api/ingest/*` | ausência | Token Bearer aceito em `/api/config`, `/api/backup/*` ou receitas |

## Histórico de re-extrações

*(Vazio — será preenchido quando `/reversa` rodar novamente sobre o código implementado.)*

## Arquivadas

*(Vazio.)*
