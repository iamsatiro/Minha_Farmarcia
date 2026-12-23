# Roadmap: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/002-perfis-e-receitas/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature `002-perfis-e-receitas` evolui o monólito Next.js 15 + Prisma 6 SQLite criado na Feature `001-acesso-pwa-e-backup` adicionando a camada de domínio familiar e documentos médicos: tabelas `Profile`, `Item`, `Prescription` e `PrescriptionItem`, seed idempotente dos 5 perfis padrão (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`), APIs REST autenticadas para perfis, catálogo de itens (com vínculo `GENERICO`/`SIMILAR` → `REFERENCIA`, validação estrita de URL `https://` da Anvisa e arquivamento lógico `is_archived`), upload e streaming autenticado de receitas médicas (`PDF`, `JPEG`, `PNG`, `WebP` até `15 MB`, preservando arquivo original, validando *magic bytes* e gravando com UUID em `/app/uploads/prescriptions/`), integração ao registro `BACKUP_ENTITIES` e novas telas responsivas (`/itens`, `/itens/[id]`, `/receitas`, `/perfis`) integradas ao `AppShell` e ao guia inicial de 3 passos.

## 2. Princípios aplicados

O arquivo `.reversa/principles.md` ainda não foi criado neste projeto; portanto, não há conflito com princípios formais registrados. Os pontos abaixo respeitam o adendo `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md` e as restrições de `_reversa_sdd/prd.md`:

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Privacidade local de dados médicos (`_reversa_sdd/prd.md#6-restrições`) | Receitas ficam fora de `public/`, em `UPLOADS_DIR/prescriptions/<uuid>.<ext>`, servidas apenas via API autenticada. | respeita |
| Sem RBAC nem contas separadas (`_reversa_sdd/prd.md#5-não-objetivos-out`) | Perfis segmentam apenas catálogo, lotes e receitas dentro da sessão única doméstica. | respeita |
| Isenção clínica explícita (`_reversa_sdd/prd.md#5-não-objetivos-out`) | Telas de cadastro e detalhe exibem aviso discreto de que o sistema não substitui orientação médica, farmacêutica ou veterinária. | respeita |
| Continuidade de backup (`_reversa_sdd/addenda/001-acesso-pwa-e-backup.md`) | `profiles`, `items`, `prescriptions` e `prescription_items` são plugados em `BACKUP_ENTITIES` mantendo JSON/CSV e ZIP de anexos 100% íntegros. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Modelar `Profile`, `Item`, `Prescription` e `PrescriptionItem` em `prisma/schema.prisma` com enum/strings validadas por Zod e migração `add_profiles_items_prescriptions` | Mantém integridade referencial (`foreign_keys=ON`), permite associação N:N entre receitas e múltiplos itens sem duplicar arquivos e prepara FKs diretas para as features `003`–`007`. | Guardar receitas como BLOB no SQLite (infla `.db` e lentifica backups JSON/CSV); chave única `item_id` na receita (duplicaria arquivos). | 🟡 |
| D-02 | Validar assinatura binária (*magic bytes*) no servidor sem dependência externa pesada (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`) e limitar upload a `15 MB` preservando arquivo original | Bloqueia arquivos mascarados com zero dependências nativas C++ e preserva legibilidade de receitas médicas conforme `/reversa-clarify`. | Confiar em `file.type` / extensão do cliente (facilmente falsificável); comprimir imagens no servidor via `sharp` (perde nitidez e exige binário nativo extra no Docker). | 🟡 |
| D-03 | Gravar anexos com gravação atômica (`<uuid>.<ext>.tmp` → `rename`) dentro de `path.join(uploadsDir, "prescriptions")` usando `crypto.randomUUID()`, e servir via `Readable.toWeb(createReadStream(...))` em `GET /api/prescriptions/[id]/file` | Previne *path traversal*, evita arquivos parciais em falhas de upload e transmite PDFs/imagens sem carregar `15 MB` na RAM. | Salvar com nome original sanitizado (risco de colisão e caracteres especiais); `readFile` em buffer único na memória. | 🟡 |
| D-04 | Validar `anvisaLeafletUrl` aceitando exclusivamente `https://` (`new URL(...)`) e gerar link de busca pré-preenchida no Bulário Eletrônico da Anvisa (`https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=...`) quando vazio | Bloqueia `javascript:`/`data:`/`http:` e atende à decisão do `/reversa-clarify` sem acoplar a scraping externo. | Aceitar `http://` ou string livre; fazer scraping do portal da Anvisa. | 🟡 |
| D-05 | Implementar arquivamento lógico (`isArchived`) para `Item` e bloqueio HTTP `409` para `DELETE /api/profiles/[id]` quando houver itens ou receitas vinculados | Preserva histórico de lotes e cotações imutáveis das próximas features (`003`–`006`). | Exclusão em cascata (destruiria rastreabilidade histórica). | 🟡 |
| D-06 | Atualizar `prisma/seed.ts` e `docker-entrypoint.sh` para garantir seed idempotente dos `5` perfis padrão (`Eu`, `Esposa`, `Filho`, `Pet`, `Uso Geral`) via `upsert` por `name` | Garante que instalações novas e atualizações de contêiner recebam os 5 perfis sem sobrescrever nomes já editados pelo usuário (exceto se todos os 5 ainda não existirem). | Seed rodado apenas uma vez em migração SQL fixa (mais rígido em testes/dev). | 🟡 |
| D-07 | Plug-in direto das 4 novas entidades no `BACKUP_ENTITIES` (`src/lib/backup/registry.ts`) e habilitação dos links `/itens` e `/receitas` no `AppShell` + passo 2 do `OnboardingSteps` | Mantém `001` e `002` coesos e atualiza o painel inicial assim que houver itens cadastrados. | Criar exportador separado para receitas/itens. | 🟡 |

## 4. Premissas

Não há marcadores `[DÚVIDA]` abertos em `_reversa_forward/002-perfis-e-receitas/requirements.md` (todos resolvidos no `/reversa-clarify` de `2026-12-22`). Premissa operacional:

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|----------|----------------------------------|-----------------|
| O `docker-entrypoint.sh` deve executar seed idempotente dos 5 perfis apenas quando a tabela `profiles` estiver vazia (`count === 0`), evitando recriar um perfil padrão que o usuário tenha renomeado intencionalmente. | `§5 RF-01` | Se rodasse `upsert` por nome após o usuário renomear `"Eu"` para `"Ítalo"`, recriaria `"Eu"` duplicado; checar `count === 0` resolve definitivamente. |

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| `storage-prisma-sqlite` | `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md` | delta-de-dados | Adiciona modelos `Profile`, `Item`, `Prescription`, `PrescriptionItem`, subdiretório `prescriptions/` em `UPLOADS_DIR` e seed dos 5 perfis quando `profiles` está vazia. |
| `backup-exporter` | `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md` | regra-alterada | Registra `profiles`, `items`, `prescriptions` e `prescription_items` em `BACKUP_ENTITIES` (`src/lib/backup/registry.ts`). |
| `profiles-catalog-service` | `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais` | componente-novo | Serviços Zod/Prisma para perfis, catálogo de itens, vínculo de referência, arquivamento e busca Anvisa. |
| `prescriptions-vault-service` | `_reversa_sdd/sdd/perfis-e-receitas.md#61-requisitos-principais` | componente-novo | Validação de *magic bytes*, gravação UUID atômica em `UPLOADS_DIR/prescriptions/`, streaming autenticado e limpeza órfã. |
| `app-shell-pwa` | `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md` | contrato-alterado | Habilita rotas `/itens`, `/itens/[id]`, `/receitas` e `/perfis` no `AppShell`, adiciona visualização mobile de receitas e atualiza guia inicial na Home. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação das tabelas `profiles`, `items`, `prescriptions` e `prescription_items` (N:N) em `prisma/schema.prisma`, com índices em `(profile_id, is_archived)`, `reference_item_id` e `expires_at`, mantendo `min_stock_units`, `dosage_tolerance_pct` e `allow_half_pill` em `Item` já preparados para as features `003` e `005`.
- Detalhe completo em: `_reversa_forward/002-perfis-e-receitas/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| `profiles-http` (`/api/profiles`, `/api/profiles/[id]`) | HTTP | `_reversa_forward/002-perfis-e-receitas/interfaces/profiles-http.md` |
| `items-http` (`/api/items`, `/api/items/[id]`) | HTTP | `_reversa_forward/002-perfis-e-receitas/interfaces/items-http.md` |
| `prescriptions-http` (`/api/prescriptions`, `/api/prescriptions/[id]`, `/api/prescriptions/[id]/file`) | HTTP / arquivo | `_reversa_forward/002-perfis-e-receitas/interfaces/prescriptions-http.md` |

## 8. Plano de migração

1. Atualizar `prisma/schema.prisma` com os modelos `Profile`, `Item`, `Prescription` e `PrescriptionItem`.
2. Gerar a migração Prisma `add_profiles_items_prescriptions` (`npx prisma migrate dev`) sem afetar os registros existentes em `app_config`.
3. Atualizar `prisma/seed.ts` e `docker-entrypoint.sh` para criar os 5 perfis padrão quando `prisma.profile.count() === 0`.
4. Atualizar `src/lib/storage.ts` (`ensureLocalStorage`) para garantir criação automática de `UPLOADS_DIR/prescriptions`.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Arquivo mascarado ou corrompido enviado no upload de receita | alto | média | Validar tamanho (`<= 15 MB`), MIME declarado e assinatura binária (*magic bytes*) no backend antes de mover para destino final. |
| Arquivo órfão em disco caso o `INSERT` no SQLite falhe após gravar o upload | médio | baixa | Gravar primeiro em `.tmp`, renomear após sucesso de escrita e envolver criação no SQLite com `unlink` de rollback no `catch`. |
| Usuário renomear perfil padrão e próximo restart recriar o nome antigo | baixo | média | Executar seed dos 5 perfis somente quando `profile.count() === 0`. |
| Navegação mobile exigir muitos toques até abrir receita ou bula na farmácia | médio | média | Exibir chips de perfil no topo de `/itens` e `/receitas`, botão direto "Receita" e "Bula Anvisa" no card (<= 2 toques a partir da lista) e modal/visualizador inline em tela cheia. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `cross-check.md` (se executado) sem CRITICAL nem HIGH
- [ ] `regression-watch.md` gerado
- [ ] Suíte Vitest cobrindo perfis (seed, bloqueio `409`), catálogo de itens (validação, referência circular `400`, URL Anvisa `https://`, arquivamento), receitas (*magic bytes*, limite `15 MB`, path traversal, `404` ausente) e `BACKUP_ENTITIES` 100% verde
- [ ] `npm run typecheck` e `npm run build` limpos
- [ ] Re-extração reversa executada e sem regressão vermelha (recomendado, não obrigatório)

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
