import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_PROFILES = [
  { name: "Eu", icon: "user", isPet: false, sortOrder: 1 },
  { name: "Esposa", icon: "heart", isPet: false, sortOrder: 2 },
  { name: "Filho", icon: "baby", isPet: false, sortOrder: 3 },
  { name: "Pet", icon: "paw-print", isPet: true, sortOrder: 4 },
  { name: "Uso Geral", icon: "home", isPet: false, sortOrder: 5 },
];

const DEFAULT_STORES = [
  {
    name: "Pague Menos",
    slug: "pague-menos",
    baseUrl: "https://www.paguemenos.com.br",
    defaultShippingBrl: 0,
    freeShippingThresholdBrl: null,
    supportsFreePickup: true,
  },
  {
    name: "Drogasil",
    slug: "drogasil",
    baseUrl: "https://www.drogasil.com.br",
    defaultShippingBrl: 0,
    freeShippingThresholdBrl: null,
    supportsFreePickup: true,
  },
  {
    name: "Amazon",
    slug: "amazon",
    baseUrl: "https://www.amazon.com.br",
    defaultShippingBrl: 0,
    freeShippingThresholdBrl: null,
    supportsFreePickup: false,
  },
  {
    name: "Mercado Livre",
    slug: "mercado-livre",
    baseUrl: "https://www.mercadolivre.com.br",
    defaultShippingBrl: 0,
    freeShippingThresholdBrl: null,
    supportsFreePickup: false,
  },
  {
    name: "iHerb",
    slug: "iherb",
    baseUrl: "https://br.iherb.com",
    defaultShippingBrl: 0,
    freeShippingThresholdBrl: null,
    supportsFreePickup: false,
  },
];

async function main() {
  await prisma.appConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      defaultCep: null,
      expiryAlertCriticalDays: 30,
      expiryAlertWarningDays: 60,
      expiryAlertInfoDays: 90,
      dosageTolerancePct: 5.0,
    },
  });

  const existingProfiles = await prisma.profile.count();
  if (existingProfiles === 0) {
    for (const profile of DEFAULT_PROFILES) {
      await prisma.profile.create({ data: profile });
    }
    console.log("Seed concluído: 5 perfis padrão criados.");
  } else {
    console.log(`Seed concluído: ${existingProfiles} perfil(is) já existente(s).`);
  }

  const existingStores = await prisma.store.count();
  if (existingStores === 0) {
    for (const store of DEFAULT_STORES) {
      await prisma.store.create({ data: store });
    }
    console.log("Seed concluído: 5 lojas padrão criadas.");
  } else {
    console.log(`Seed concluído: ${existingStores} loja(s) já existente(s).`);
  }
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
