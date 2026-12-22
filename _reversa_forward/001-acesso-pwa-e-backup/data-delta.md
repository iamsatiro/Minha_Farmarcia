# Data Delta: Acesso, PWA, Infraestrutura Self-Hosted e Backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/001-acesso-pwa-e-backup/roadmap.md`

## 1. Baseline

Repositório greenfield: **nenhuma tabela, schema Prisma ou migração pré-existente** em `/home/antigravity/iamsatiro/Minha_Farmarcia`. Esta feature estabelece o schema SQLite inicial e a política de volumes locais.

## 2. Configuração do datasource (Prisma 6 + SQLite)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL") // produção: file:/app/data/minha-farmacia.db
}
```

Pragmas aplicados no singleton `src/lib/db.ts` ao inicializar a conexão:

- `PRAGMA journal_mode = WAL;` (leituras concorrentes com escritas e menor risco de lock)
- `PRAGMA busy_timeout = 5000;` (espera de até `5s` antes de retornar erro de lock)
- `PRAGMA foreign_keys = ON;` (integridade referencial obrigatória para módulos `002`–`007`)

## 3. Entidade nova: `AppConfig` (`app_config`)

```prisma
model AppConfig {
  id                      Int      @id @default(1)
  defaultCep              String?  @map("default_cep")
  expiryAlertCriticalDays Int      @default(30) @map("expiry_alert_critical_days")
  expiryAlertWarningDays  Int      @default(60) @map("expiry_alert_warning_days")
  expiryAlertInfoDays     Int      @default(90) @map("expiry_alert_info_days")
  dosageTolerancePct      Float    @default(5.0) @map("dosage_tolerance_pct")
  updatedAt               DateTime @updatedAt @map("updated_at")

  @@map("app_config")
}
```

### Invariantes e validação de domínio (Zod)

| Campo | Tipo SQLite | Padrão | Regra de validação |
|-------|-------------|--------|--------------------|
| `id` | `INTEGER PRIMARY KEY` | `1` | Singleton fixo; rotas sempre leem/atualizam `id = 1`. |
| `default_cep` | `TEXT NULL` | `NULL` | `null` ou exatamente `8` dígitos numéricos (`/^\d{8}$/`; máscara removida antes da validação). |
| `expiry_alert_critical_days` | `INTEGER NOT NULL` | `30` | Inteiro `>= 1` e `< expiry_alert_warning_days`. |
| `expiry_alert_warning_days` | `INTEGER NOT NULL` | `60` | Inteiro `> expiry_alert_critical_days` e `< expiry_alert_info_days`. |
| `expiry_alert_info_days` | `INTEGER NOT NULL` | `90` | Inteiro `> expiry_alert_warning_days` e `<= 365`. |
| `dosage_tolerance_pct` | `REAL NOT NULL` | `5.0` | Número finito entre `0` e `50` (inclusive). |
| `updated_at` | `DATETIME NOT NULL` | `now()` | Atualizado automaticamente pelo Prisma em toda gravação. |

## 4. Registro extensível de exportação (`BACKUP_ENTITIES`)

Para evitar reescrever o exportador a cada módulo (`002`–`007`), `src/lib/backup/registry.ts` define um mapa declarativo:

```ts
export interface BackupEntityDescriptor {
  key: string;             // ex.: "app_config"
  label: string;           // ex.: "Configurações Globais"
  columns: string[];       // ordem fixa das colunas CSV
  fetchAll: () => Promise<Array<Record<string, unknown>>>;
}
```

- **Feature `001`:** registra `app_config`.
- **Evoluções futuras (`002`–`007`):** adicionar `profiles`, `items`, `prescriptions`, `prescription_items`, `stock_lots`, `dosage_regimens`, `stock_movements`, `stores`, `price_entries`, `approved_combinations`, `approved_combination_parts`, `vitamin_nutrients`, `purchase_decisions`, `purchase_decision_items`, `ai_extraction_logs`.

## 5. Volumes locais

| Variável `.env` | Caminho no contêiner | Conteúdo | Exportação |
|-----------------|----------------------|----------|------------|
| `DATABASE_URL` | `file:/app/data/minha-farmacia.db` | Banco SQLite + WAL/SHM | JSON completo + CSV (`;` UTF-8) |
| `UPLOADS_DIR` | `/app/uploads` | Anexos de receitas (cria subpasta `prescriptions/` quando módulo `002` entrar) | ZIP em streaming (`GET /api/backup/uploads`) |

## 6. Migrações e rollback

- **Migração inicial:** `prisma/migrations/<timestamp>_init_app_config/migration.sql` criando `app_config`.
- **Seed idempotente (`prisma/seed.ts`):** `prisma.appConfig.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } })` — garante criação inicial sem jamais sobrescrever valores já editados pelo usuário.
- **Rollback operacional:** interromper contêiner, restaurar cópia anterior de `/app/data/minha-farmacia.db` (e `/app/uploads` se aplicável) e subir a tag anterior da imagem Docker. Não há endpoint de restauração na UI na V1.
