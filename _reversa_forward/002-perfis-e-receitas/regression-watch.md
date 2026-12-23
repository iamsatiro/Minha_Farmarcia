# Regression Watch: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`

| ID | Área | Comportamento a vigiar | Como validar |
|----|------|------------------------|--------------|
| W011 | Seed de perfis | Seed condicional deve criar 5 perfis padrão somente se `profiles` estiver vazia | `npx prisma db seed` repetido não duplica perfis |
| W012 | Exclusão de perfil | `DELETE /api/profiles/[id]` deve retornar `409` se houver itens ou receitas vinculadas | Smoke test HTTP + `profiles.ts` |
| W013 | URL Anvisa | Rejeitar URLs sem `https://` (ex.: `javascript:`) e usar `buildAnvisaSearchUrl` como fallback | `tests/profiles-and-items.test.ts` |
| W014 | Referência circular | Item não pode referenciar a si mesmo como medicamento referência (`400`) | `tests/profiles-and-items.test.ts` |
| W015 | Arquivamento lógico | `DELETE /api/items/[id]` apenas marca `isArchived = true` preservando histórico | `items.ts` + smoke test |
| W016 | Magic bytes upload | Rejeitar arquivos mascarados (ex.: `MZ...` renomeado para `.pdf`) com `400` e `>15MB` com `413` | `tests/prescriptions-magic-bytes.test.ts` |
| W017 | Download protegido | `GET /api/prescriptions/[id]/file` exige sessão (`401`) e envia `X-Content-Type-Options: nosniff` | Smoke test HTTP `next start` |
| W018 | Backup atualizado | Export JSON/CSV/ZIP inclui `profiles`, `items`, `prescriptions` e `prescription_items` | `tests/backup-export.test.ts` |
