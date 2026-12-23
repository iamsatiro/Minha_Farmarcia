# Actions: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/002-perfis-e-receitas/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 20 |
| Paralelizáveis (`[//]`) | 17 |
| Maior cadeia de dependência | 9 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Atualizar `prisma/schema.prisma` com os modelos `Profile`, `Item`, `Prescription` e `PrescriptionItem` e gerar migração `add_profiles_items_prescriptions` | - | `[//]` | `prisma/schema.prisma` | 🟡 | [X] |
| T002 | Atualizar `prisma/seed.ts` e `docker-entrypoint.sh` para seed condicional dos `5` perfis padrão (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`) quando `profiles` está vazia | T001 | `[//]` | `prisma/seed.ts` | 🟡 | [X] |
| T003 | Atualizar `src/lib/storage.ts` com `resolvePrescriptionsDir()` e criação automática de `UPLOADS_DIR/prescriptions` | - | `[//]` | `src/lib/storage.ts` | 🟡 | [X] |
| T004 | Aplicar migração no banco local (`npx prisma generate`, `prisma migrate deploy` e `prisma db seed`) | T001, T002 | - | `prisma/migrations/migration_lock.toml` | 🟡 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T005 | Criar testes unitários de validação de *magic bytes* (`PDF`, `JPEG`, `PNG`, `WebP`, rejeição de executável mascarado e limite `15 MB`) | T004 | `[//]` | `tests/prescriptions-magic-bytes.test.ts` | 🟡 | [X] |
| T006 | Criar testes unitários de perfis e catálogo (`https://` Anvisa, `buildAnvisaSearchUrl`, referência circular `400`, arquivamento lógico) | T004 | `[//]` | `tests/profiles-and-items.test.ts` | 🟡 | [X] |
| T007 | Atualizar `tests/backup-export.test.ts` verificando registro de `profiles`, `items`, `prescriptions` e `prescription_items` em `BACKUP_ENTITIES` | T004 | `[//]` | `tests/backup-export.test.ts` | 🟡 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | Implementar `src/lib/prescriptions/magic-bytes.ts` para detecção binária de `PDF`, `JPEG`, `PNG` e `WebP` e validação de tamanho máximo `15 MB` | T004 | `[//]` | `src/lib/prescriptions/magic-bytes.ts` | 🟡 | [X] |
| T009 | Implementar `src/lib/profiles/profiles.ts` (schemas Zod, listagem com contagens, criação/renomeação e bloqueio `409` se em uso) | T004 | `[//]` | `src/lib/profiles/profiles.ts` | 🟡 | [X] |
| T010 | Implementar `src/lib/items/items.ts` (schemas Zod, validação `https://` Anvisa, `buildAnvisaSearchUrl`, referência bidirecional e arquivamento lógico) | T004 | `[//]` | `src/lib/items/items.ts` | 🟡 | [X] |
| T011 | Implementar `src/lib/prescriptions/prescriptions.ts` (gravação atômica UUID em `prescriptions/`, rollback em falha de DB, streaming e status de validade) e atualizar `src/lib/backup/registry.ts` | T003, T008 | `[//]` | `src/lib/prescriptions/prescriptions.ts` | 🟡 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T012 | Implementar rotas `GET`/`POST /api/profiles` e `PATCH`/`DELETE /api/profiles/[id]` conforme `interfaces/profiles-http.md` | T009 | `[//]` | `src/app/api/profiles/route.ts` | 🟡 | [X] |
| T013 | Implementar rotas `GET`/`POST /api/items` e `GET`/`PATCH`/`DELETE /api/items/[id]` conforme `interfaces/items-http.md` | T010 | `[//]` | `src/app/api/items/route.ts` | 🟡 | [X] |
| T014 | Implementar rotas `GET`/`POST /api/prescriptions`, `PATCH`/`DELETE /api/prescriptions/[id]` e `GET /api/prescriptions/[id]/file` conforme `interfaces/prescriptions-http.md` | T011 | `[//]` | `src/app/api/prescriptions/route.ts` | 🟡 | [X] |
| T015 | Criar `src/components/clinical-disclaimer.tsx`, atualizar `src/components/app-shell.tsx` (habilitar `/itens` e `/receitas`) e atualizar `src/components/onboarding-steps.tsx` + `src/app/(protected)/page.tsx` | T010 | `[//]` | `src/components/app-shell.tsx` | 🟡 | [X] |
| T016 | Implementar `src/components/profiles-manager.tsx` e página `/perfis` (`src/app/(protected)/perfis/page.tsx`) | T012, T015 | `[//]` | `src/app/(protected)/perfis/page.tsx` | 🟡 | [X] |
| T017 | Implementar `src/components/items-catalog.tsx`, `src/components/item-detail-view.tsx` e páginas `/itens` e `/itens/[id]` com filtro por perfil, referência/equivalentes e atalho Anvisa | T013, T014, T015 | `[//]` | `src/app/(protected)/itens/page.tsx` | 🟡 | [X] |
| T018 | Implementar `src/components/prescriptions-vault.tsx`, `src/components/prescription-viewer-modal.tsx` e página `/receitas` otimizada para `<= 2` toques no mobile | T013, T014, T015 | `[//]` | `src/app/(protected)/receitas/page.tsx` | 🟡 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T019 | Executar `npm run typecheck`, `npm test` (Vitest) e `npm run build` validando todas as rotas novas e zero segredos no bundle cliente | T005, T006, T007, T016, T017, T018 | - | `src/lib/backup/registry.ts` | 🟡 | [X] |
| T020 | Executar smoke test HTTP em produção cobrindo `/api/profiles`, `/api/items`, `/api/prescriptions` (upload/download/401/400) e backup JSON/CSV/ZIP atualizado | T019 | - | `tests/prescriptions-magic-bytes.test.ts` | 🟡 | [X] |

## Notas de execução

> Reservado para `/reversa-coding` registrar avisos ou observações durante a execução.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
