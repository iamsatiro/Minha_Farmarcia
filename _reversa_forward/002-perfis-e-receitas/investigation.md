# Investigation: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/002-perfis-e-receitas/roadmap.md`

## 1. Inspeção do código existente (Feature 001)

- `prisma/schema.prisma`: contém `AppConfig` (`app_config`) com Prisma 6 (`provider = "sqlite"`).
- `src/lib/storage.ts`: provê `resolveUploadsDir()` e `ensureLocalStorage()`; será estendido com `resolvePrescriptionsDir()` (`path.join(resolveUploadsDir(), "prescriptions")`).
- `src/lib/backup/registry.ts`: exporta `BACKUP_ENTITIES` (atualmente `app_config`); aceita novas entidades mantendo compatibilidade total com `GET /api/backup/export?format=json` e `format=csv`.
- `src/components/app-shell.tsx`: já possui entradas placeholder `/itens` e `/receitas` marcadas `available: false` — serão ativadas (`available: true`), além da gestão de perfis em `/perfis` (acessível por `/itens` e `/configuracoes`).
- `src/middleware.ts`: já protege todas as novas rotas `/itens*`, `/receitas*`, `/perfis*` e `/api/profiles*`, `/api/items*`, `/api/prescriptions*` por sessão `mf_session`.

## 2. Validação de arquivos por *Magic Bytes*

Sem dependências nativas externas, `src/lib/prescriptions/magic-bytes.ts` inspeciona os primeiros `12 bytes` do `Uint8Array` lido do `File`:

| Formato | Extensão gravada | MIME | Assinatura binária verificada |
|---------|------------------|------|-------------------------------|
| PDF | `.pdf` | `application/pdf` | Bytes `0..4` == `0x25 0x50 0x44 0x46 0x2D` (`%PDF-`) |
| JPEG | `.jpg` | `image/jpeg` | Bytes `0..2` == `0xFF 0xD8 0xFF` |
| PNG | `.png` | `image/png` | Bytes `0..7` == `0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A` |
| WebP | `.webp` | `image/webp` | Bytes `0..3` == `RIFF` e bytes `8..11` == `WEBP` |

Qualquer arquivo que exceda `15 * 1024 * 1024` bytes (`15 MB`) ou não bata com a assinatura esperada é rejeitado antes de tocar o disco.

## 3. Busca no Bulário Eletrônico da Anvisa

- URL salva pelo usuário (`anvisaLeafletUrl`): validada com `new URL(url)` exigindo `protocol === "https:"` (rejeitando `http:`, `javascript:`, `data:` etc.).
- Atalho quando `anvisaLeafletUrl` está vazio: função pura `buildAnvisaSearchUrl(query)` gera `https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=${encodeURIComponent(term)}` usando `activeIngredient` (ou `name` como fallback).

## 4. Mapa de arquivos planejados

```text
prisma/
  schema.prisma                         (atualizar: Profile, Item, Prescription, PrescriptionItem)
  seed.ts                               (atualizar: seed condicional dos 5 perfis padrão)
  migrations/<ts>_add_profiles_items_prescriptions/migration.sql
docker-entrypoint.sh                    (atualizar: seed condicional de perfis se count === 0)
src/
  lib/
    storage.ts                          (atualizar: resolvePrescriptionsDir)
    backup/registry.ts                  (atualizar: registrar profiles, items, prescriptions, prescription_items)
    profiles/
      profiles.ts                       (Zod + list/create/rename/delete com 409 se vinculado)
    items/
      items.ts                          (Zod + list/get/create/update/archive + Anvisa URL helpers)
    prescriptions/
      magic-bytes.ts                    (detecção e validação binária)
      prescriptions.ts                  (upload atômico UUID, list, getFileStream, delete)
  app/
    api/
      profiles/
        route.ts                        (GET, POST)
        [id]/route.ts                   (PATCH, DELETE)
      items/
        route.ts                        (GET, POST)
        [id]/route.ts                   (GET, PATCH, DELETE/archive)
      prescriptions/
        route.ts                        (GET, POST multipart)
        [id]/
          route.ts                      (PATCH, DELETE)
          file/route.ts                 (GET streaming autenticado + nosniff)
    (protected)/
      page.tsx                          (atualizar: mostrar contadores e estado vazio real)
      itens/
        page.tsx                        (catálogo com filtro por perfil/categoria/status + criação)
        [id]/page.tsx                   (detalhe do item, referência/irmãos, receitas e bula Anvisa)
      receitas/
        page.tsx                        (lista mobile-first com filtro por perfil, validade e visualizador tela cheia)
      perfis/
        page.tsx                        (gestão simples dos perfis familiares)
  components/
    app-shell.tsx                       (atualizar: habilitar /itens e /receitas)
    onboarding-steps.tsx                (atualizar: refletir passo 2 concluído quando houver itens)
    clinical-disclaimer.tsx             (aviso discreto de isenção clínica / veterinária)
    items-catalog.tsx
    item-detail-view.tsx
    prescriptions-vault.tsx
    prescription-viewer-modal.tsx
    profiles-manager.tsx
tests/
  profiles-and-items.test.ts
  prescriptions-magic-bytes.test.ts
```
