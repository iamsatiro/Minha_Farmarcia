# Adendo: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Entrega da segmentação familiar multi-perfil (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`), do catálogo unificado de medicamentos, vitaminas e suplementos (com vínculo entre genéricos/similares e medicamento referência e atalho/busca oficial de bula na Anvisa) e do cofre local autenticado de receitas médicas e veterinárias em PDF/imagem original. Foram concluídas `20/20` ações previstas em `_reversa_forward/002-perfis-e-receitas/actions.md`, validadas por `26` testes unitários (Vitest), build de produção Next.js 15 e smoke test HTTP ponta a ponta.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in` | `componente-novo` | Gestão multi-perfil (`/perfis`), catálogo de itens (`/itens`, `/itens/[id]`) e cofre de receitas (`/receitas`) implementados e habilitados na navegação do PWA. |
| `_reversa_sdd/sdd/perfis-e-receitas.md` | `#6-requisitos-funcionais` (RF-01) | `componente-novo` | Seed condicional de `5` perfis padrão em `prisma/seed.ts` + CRUD em `/api/profiles` com bloqueio `409` para exclusão de perfis em uso. |
| `_reversa_sdd/sdd/perfis-e-receitas.md` | `#6-requisitos-funcionais` (RF-02, RF-03, RF-04) | `componente-novo` | Catálogo `/api/items` com filtros por perfil/categoria/status, vínculo bidirecional referência↔genérico/similar, proteção contra autorreferência circular (`400`), arquivamento lógico e validação `https://` + busca pré-preenchida no Bulário Anvisa. |
| `_reversa_sdd/sdd/perfis-e-receitas.md` | `#6-requisitos-funcionais` (RF-05, RF-06, RF-07, RF-08) | `componente-novo` | Cofre `/api/prescriptions` com validação por *magic bytes* (`PDF`, `JPEG`, `PNG`, `WebP` até `15 MB`), preservação original em `UPLOADS_DIR/prescriptions`, streaming autenticado com `X-Content-Type-Options: nosniff` e visualizador em tela cheia (`<= 2` toques). |
| `_reversa_sdd/sdd/perfis-e-receitas.md` | `#6-requisitos-funcionais` (RF-09) | `regra-nova` | `ClinicalDisclaimer` exibido nos cadastros/detalhes de itens e receitas, com nota médico-veterinária para perfis `Pet`. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `Registro de backup` | `delta-de-dados` | `BACKUP_ENTITIES` ampliado com `profiles`, `items`, `prescriptions` e `prescription_items` para exportação JSON/CSV/ZIP. |

## Regras sob vigilância

- `W011`, `W012`, `W013`, `W014`, `W015`, `W016`, `W017`, `W018` — detalhadas em `_reversa_forward/002-perfis-e-receitas/regression-watch.md`.

## Fontes

- `_reversa_forward/002-perfis-e-receitas/requirements.md`
- `_reversa_forward/002-perfis-e-receitas/actions.md`
- `_reversa_forward/002-perfis-e-receitas/progress.jsonl`
- `_reversa_forward/002-perfis-e-receitas/legacy-impact.md`
- `_reversa_forward/002-perfis-e-receitas/regression-watch.md`
