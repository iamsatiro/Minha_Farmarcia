# Data Delta: Perfis Familiares, Catálogo de Itens e Receitas Médicas

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/002-perfis-e-receitas/roadmap.md`

## 1. Baseline

Schema atual (`prisma/schema.prisma`) possui apenas `AppConfig` (`app_config`). Nenhuma alteração destrutiva é feita em `app_config`.

## 2. Novas entidades Prisma

```prisma
model Profile {
  id            String         @id @default(cuid())
  name          String         @unique
  icon          String?
  isPet         Boolean        @default(false) @map("is_pet")
  sortOrder     Int            @default(0) @map("sort_order")
  createdAt     DateTime       @default(now()) @map("created_at")
  items         Item[]
  prescriptions Prescription[]

  @@map("profiles")
}

model Item {
  id                 String             @id @default(cuid())
  profileId          String             @map("profile_id")
  name               String
  category           String             // MEDICAMENTO | VITAMINA | SUPLEMENTO
  drugType           String             @default("NAO_APLICAVEL") @map("drug_type") // REFERENCIA | GENERICO | SIMILAR | NAO_APLICAVEL
  activeIngredient   String             @map("active_ingredient")
  brand              String?
  dosageValue        Float?             @map("dosage_value")
  dosageUnit         String?            @map("dosage_unit")
  presentation       String?
  referenceItemId    String?            @map("reference_item_id")
  anvisaLeafletUrl   String?            @map("anvisa_leaflet_url")
  minStockUnits      Float              @default(0) @map("min_stock_units")
  dosageTolerancePct Float?             @map("dosage_tolerance_pct")
  allowHalfPill      Boolean            @default(false) @map("allow_half_pill")
  notes              String?
  isArchived         Boolean            @default(false) @map("is_archived")
  createdAt          DateTime           @default(now()) @map("created_at")
  updatedAt          DateTime           @updatedAt @map("updated_at")

  profile         Profile            @relation(fields: [profileId], references: [id], onDelete: Restrict)
  referenceItem   Item?              @relation("ItemReference", fields: [referenceItemId], references: [id], onDelete: SetNull)
  equivalents     Item[]             @relation("ItemReference")
  prescriptions   PrescriptionItem[]

  @@index([profileId, isArchived])
  @@index([referenceItemId])
  @@map("items")
}

model Prescription {
  id               String             @id @default(cuid())
  profileId        String             @map("profile_id")
  title            String
  prescriberName   String?            @map("prescriber_name")
  issuedAt         DateTime?          @map("issued_at")
  expiresAt        DateTime?          @map("expires_at")
  isControlled     Boolean            @default(false) @map("is_controlled")
  storageKey       String             @unique @map("storage_key")
  originalFilename String             @map("original_filename")
  mimeType         String             @map("mime_type")
  sizeBytes        Int                @map("size_bytes")
  createdAt        DateTime           @default(now()) @map("created_at")

  profile Profile            @relation(fields: [profileId], references: [id], onDelete: Restrict)
  items   PrescriptionItem[]

  @@index([profileId, issuedAt])
  @@index([expiresAt])
  @@map("prescriptions")
}

model PrescriptionItem {
  prescriptionId String @map("prescription_id")
  itemId         String @map("item_id")

  prescription Prescription @relation(fields: [prescriptionId], references: [id], onDelete: Cascade)
  item         Item         @relation(fields: [itemId], references: [id], onDelete: Restrict)

  @@id([prescriptionId, itemId])
  @@map("prescription_items")
}
```

## 3. Seed padrão e integração ao Backup

- **Perfis padrão (se `profile.count() === 0`):**
  1. `Eu` (`isPet: false`, `sortOrder: 1`)
  2. `Esposa` (`isPet: false`, `sortOrder: 2`)
  3. `Filho` (`isPet: false`, `sortOrder: 3`)
  4. `Pet` (`isPet: true`, `sortOrder: 4`)
  5. `Uso Geral` (`isPet: false`, `sortOrder: 5`)
- **Registro `BACKUP_ENTITIES`:** adiciona `profiles`, `items`, `prescriptions` e `prescription_items` ao JSON e CSV exportáveis.
- **Volume de uploads:** subdiretório `UPLOADS_DIR/prescriptions/` criado sob demanda; arquivos gravados como `<uuid>.<ext>` e automaticamente incluídos no `GET /api/backup/uploads` (ZIP streaming).
