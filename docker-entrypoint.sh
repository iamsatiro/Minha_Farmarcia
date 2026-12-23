#!/bin/sh
set -e

mkdir -p /app/data /app/uploads/prescriptions

if [ "$(id -u)" = "0" ]; then
  chown -R nextjs:nodejs /app/data /app/uploads
  exec runuser -u nextjs -- "$0" "$@"
fi

echo "[minha-farmacia] Aplicando migrações Prisma..."
node /app/prisma-cli/node_modules/prisma/build/index.js migrate deploy --schema=/app/prisma/schema.prisma

echo "[minha-farmacia] Garantindo seed idempotente (AppConfig e perfis padrão)..."
node -e '
import("@prisma/client").then(async ({ PrismaClient }) => {
  const prisma = new PrismaClient();
  try {
    await prisma.appConfig.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        defaultCep: null,
        expiryAlertCriticalDays: 30,
        expiryAlertWarningDays: 60,
        expiryAlertInfoDays: 90,
        dosageTolerancePct: 5.0
      }
    });

    const count = await prisma.profile.count();
    if (count === 0) {
      const defaults = [
        { name: "Eu", icon: "user", isPet: false, sortOrder: 1 },
        { name: "Esposa", icon: "heart", isPet: false, sortOrder: 2 },
        { name: "Filho", icon: "baby", isPet: false, sortOrder: 3 },
        { name: "Pet", icon: "paw-print", isPet: true, sortOrder: 4 },
        { name: "Uso Geral", icon: "home", isPet: false, sortOrder: 5 }
      ];
      for (const p of defaults) {
        await prisma.profile.create({ data: p });
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}).catch((err) => {
  console.error("[minha-farmacia] Erro no seed:", err);
  process.exit(1);
});
'

echo "[minha-farmacia] Iniciando servidor..."
exec "$@"
