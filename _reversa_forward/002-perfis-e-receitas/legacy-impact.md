# Legacy Impact: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Contexto: Greenfield (evolução sobre fundação `001-acesso-pwa-e-backup`)

## Resumo de Impacto na Base Existente

1. **Banco de Dados (`prisma/schema.prisma`, `prisma/seed.ts`, `docker-entrypoint.sh`)**:
   - Adicionados modelos `Profile`, `Item`, `Prescription` e `PrescriptionItem` com migração `20261222180000_add_profiles_items_prescriptions`.
   - Seed condicional no boot do container/dev cria `Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral` apenas quando `profiles` está vazia.
2. **Armazenamento e Backup (`src/lib/storage.ts`, `src/lib/backup/registry.ts`)**:
   - `resolvePrescriptionsDir()` isola arquivos originais em `UPLOADS_DIR/prescriptions`.
   - `BACKUP_ENTITIES` passa a incluir `profiles`, `items`, `prescriptions` e `prescription_items` nos exports JSON, CSV e ZIP.
3. **Navegação e Dashboard (`src/components/app-shell.tsx`, `src/components/onboarding-steps.tsx`, `src/app/(protected)/page.tsx`)**:
   - Rotas `/itens` e `/receitas` habilitadas no menu lateral e na barra inferior mobile (4 colunas).
   - Dashboard exibe contadores ativos de perfis, itens e receitas e marca o passo 2 do onboarding ao cadastrar itens.
4. **Segurança e Conformidade**:
   - Todas as rotas `/api/profiles*`, `/api/items*`, `/api/prescriptions*` e páginas protegidas herdam o middleware de sessão.
   - Upload de receitas valida *magic bytes* binários (`PDF`, `JPEG`, `PNG`, `WebP`) até `15 MB` e serve inline com `X-Content-Type-Options: nosniff`.
   - `ClinicalDisclaimer` exibido em cadastros/detalhes de itens e receitas, incluindo nota médico-veterinária para perfis Pet.
