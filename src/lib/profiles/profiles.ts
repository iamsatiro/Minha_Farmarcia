import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";

export const profileCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Informe o nome do perfil.")
      .max(40, "Nome deve ter no máximo 40 caracteres."),
    isPet: z.boolean().optional().default(false),
    icon: z.string().trim().max(40).nullable().optional(),
  })
  .strict();

export const profilePatchSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Informe o nome do perfil.")
      .max(40, "Nome deve ter no máximo 40 caracteres.")
      .optional(),
    isPet: z.boolean().optional(),
    icon: z.string().trim().max(40).nullable().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();

export interface ProfileDto {
  id: string;
  name: string;
  icon: string | null;
  isPet: boolean;
  sortOrder: number;
  createdAt: string;
  itemsCount: number;
  prescriptionsCount: number;
}

export async function listProfiles(): Promise<ProfileDto[]> {
  await ensureSqlitePragmas();
  const rows = await prisma.profile.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          items: true,
          prescriptions: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    icon: row.icon,
    isPet: row.isPet,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    itemsCount: row._count.items,
    prescriptionsCount: row._count.prescriptions,
  }));
}

export async function createProfile(raw: unknown): Promise<
  | { ok: true; profile: ProfileDto }
  | { ok: false; status: 400 | 409; error: string; message: string }
> {
  const parsed = profileCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const duplicate = await prisma.profile.findUnique({
    where: { name: parsed.data.name },
  });
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: "duplicate_profile",
      message: "Já existe um perfil com este nome.",
    };
  }

  const maxSort = await prisma.profile.aggregate({ _max: { sortOrder: true } });
  const created = await prisma.profile.create({
    data: {
      name: parsed.data.name,
      isPet: parsed.data.isPet,
      icon: parsed.data.icon ?? null,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  return {
    ok: true,
    profile: {
      id: created.id,
      name: created.name,
      icon: created.icon,
      isPet: created.isPet,
      sortOrder: created.sortOrder,
      createdAt: created.createdAt.toISOString(),
      itemsCount: 0,
      prescriptionsCount: 0,
    },
  };
}

export async function updateProfile(
  id: string,
  raw: unknown
): Promise<
  | { ok: true; profile: ProfileDto }
  | { ok: false; status: 400 | 404 | 409; error: string; message: string }
> {
  const parsed = profilePatchSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const existing = await prisma.profile.findUnique({ where: { id } });
  if (!existing) {
    return {
      ok: false,
      status: 404,
      error: "not_found",
      message: "Perfil não encontrado.",
    };
  }

  if (parsed.data.name && parsed.data.name !== existing.name) {
    const duplicate = await prisma.profile.findUnique({
      where: { name: parsed.data.name },
    });
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: "duplicate_profile",
        message: "Já existe um perfil com este nome.",
      };
    }
  }

  const updated = await prisma.profile.update({
    where: { id },
    data: parsed.data,
    include: {
      _count: {
        select: { items: true, prescriptions: true },
      },
    },
  });

  return {
    ok: true,
    profile: {
      id: updated.id,
      name: updated.name,
      icon: updated.icon,
      isPet: updated.isPet,
      sortOrder: updated.sortOrder,
      createdAt: updated.createdAt.toISOString(),
      itemsCount: updated._count.items,
      prescriptionsCount: updated._count.prescriptions,
    },
  };
}

export async function deleteProfile(id: string): Promise<
  | { ok: true }
  | { ok: false; status: 404 | 409; error: string; message: string }
> {
  await ensureSqlitePragmas();
  const existing = await prisma.profile.findUnique({
    where: { id },
    include: {
      _count: { select: { items: true, prescriptions: true } },
    },
  });

  if (!existing) {
    return {
      ok: false,
      status: 404,
      error: "not_found",
      message: "Perfil não encontrado.",
    };
  }

  if (existing._count.items > 0 || existing._count.prescriptions > 0) {
    return {
      ok: false,
      status: 409,
      error: "profile_in_use",
      message:
        "Este perfil possui itens ou receitas vinculados. Reatribua-os antes de excluir.",
    };
  }

  await prisma.profile.delete({ where: { id } });
  return { ok: true };
}
