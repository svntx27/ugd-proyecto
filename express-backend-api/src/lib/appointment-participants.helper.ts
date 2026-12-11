import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface FormattedParticipant {
  user_id: string;
  doctorando_id: string | null;
  nombre: string;
  email: string;
  cedula: string | null;
  is_pre_registered: boolean;
  added_by: string | null;
  added_at: string;
}

interface RawParticipantRow {
  appointmentId: number;
  userId: string | null;
  doctorandoId: string | null;
  addedBy: string | null;
  addedAt: Date;
  userName: string | null;
  userEmail: string | null;
  docId: string | null;
  docNombres: string | null;
  docApellidos: string | null;
  docEmail: string | null;
  docCedula: string | null;
}

export interface ResolvedParticipantTarget {
  userId: string | null;
  doctorandoId: string | null;
  notifyUserId: string | null;
}

/**
 * Obtiene los participantes (con cuenta activa o pre-registrados) agrupados por appointmentId.
 */
export async function getParticipantsByAppointmentIds(
  appointmentIds: number[]
): Promise<Map<number, FormattedParticipant[]>> {
  const result = new Map<number, FormattedParticipant[]>();
  if (appointmentIds.length === 0) return result;

  const rows = await prisma.$queryRaw<RawParticipantRow[]>`
    SELECT
      ap."appointmentId" AS "appointmentId",
      COALESCE(ap."userId", d."userId") AS "userId",
      ap."doctorandoId" AS "doctorandoId",
      ap."addedBy" AS "addedBy",
      ap."addedAt" AS "addedAt",
      u."name" AS "userName",
      u."email" AS "userEmail",
      d."id" AS "docId",
      d."nombres" AS "docNombres",
      d."apellidos" AS "docApellidos",
      d."correoInstitucional" AS "docEmail",
      d."cedula" AS "docCedula"
    FROM "appointment_participants" ap
    LEFT JOIN "doctorandos" d
      ON (ap."doctorandoId" IS NOT NULL AND d."id" = ap."doctorandoId")
      OR (ap."doctorandoId" IS NULL AND ap."userId" IS NOT NULL AND d."userId" = ap."userId")
    LEFT JOIN "users" u ON u."id" = COALESCE(ap."userId", d."userId")
    WHERE ap."appointmentId" IN (${Prisma.join(appointmentIds)})
    ORDER BY ap."addedAt" ASC, COALESCE(u."name", CONCAT(d."nombres", ' ', d."apellidos")) ASC
  `;

  for (const row of rows) {
    const apptId = Number(row.appointmentId);
    const docFullName = `${row.docNombres || ""} ${row.docApellidos || ""}`.trim();
    const resolvedDocId = row.doctorandoId || row.docId || null;
    const prefixedDocId = resolvedDocId
      ? resolvedDocId.startsWith("doc_")
        ? resolvedDocId
        : `doc_${resolvedDocId}`
      : "";
    const stableId = row.userId || prefixedDocId;
    if (!stableId) continue;

    const list = result.get(apptId) || [];
    list.push({
      user_id: stableId,
      doctorando_id: resolvedDocId,
      nombre: row.userName || docFullName || "Doctorando UGD",
      email: row.userEmail || row.docEmail || "",
      cedula: row.docCedula || null,
      is_pre_registered: !row.userId,
      added_by: row.addedBy || null,
      added_at: row.addedAt instanceof Date ? row.addedAt.toISOString() : String(row.addedAt),
    });
    result.set(apptId, list);
  }

  return result;
}

export async function getParticipantAppointmentIdsForUser(
  userId?: string | null,
  doctorandoId?: string | null
): Promise<number[]> {
  if (!userId && !doctorandoId) return [];

  if (userId && doctorandoId) {
    const rows = await prisma.$queryRaw<Array<{ appointmentId: number }>>`
      SELECT DISTINCT "appointmentId"
      FROM "appointment_participants"
      WHERE "userId" = ${userId} OR "doctorandoId" = ${doctorandoId}
    `;
    return rows.map((r) => Number(r.appointmentId));
  }

  if (userId) {
    const rows = await prisma.$queryRaw<Array<{ appointmentId: number }>>`
      SELECT DISTINCT "appointmentId"
      FROM "appointment_participants"
      WHERE "userId" = ${userId}
    `;
    return rows.map((r) => Number(r.appointmentId));
  }

  const rows = await prisma.$queryRaw<Array<{ appointmentId: number }>>`
    SELECT DISTINCT "appointmentId"
    FROM "appointment_participants"
    WHERE "doctorandoId" = ${doctorandoId}
  `;
  return rows.map((r) => Number(r.appointmentId));
}

export async function isUserParticipantInAppointment(
  appointmentId: number,
  userId: string,
  doctorandoId?: string | null
): Promise<boolean> {
  if (doctorandoId) {
    const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS(
        SELECT 1
        FROM "appointment_participants"
        WHERE "appointmentId" = ${appointmentId}
          AND ("userId" = ${userId} OR "doctorandoId" = ${doctorandoId})
      ) AS "exists"
    `;
    return Boolean(rows[0]?.exists);
  }

  const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
    SELECT EXISTS(
      SELECT 1
      FROM "appointment_participants"
      WHERE "appointmentId" = ${appointmentId} AND "userId" = ${userId}
    ) AS "exists"
  `;
  return Boolean(rows[0]?.exists);
}

/**
 * Resuelve un identificador recibido del frontend (puede ser user.id, doctorando.id como "doc_1",
 * o "doc_<uuid>") hacia su par (userId, doctorandoId) real en PostgreSQL.
 */
export async function resolveParticipantTarget(
  rawId: string
): Promise<ResolvedParticipantTarget | null> {
  const clean = String(rawId || "").trim();
  if (!clean) return null;

  // 1. Coincidencia directa por User.id
  const user = await prisma.user.findUnique({
    where: { id: clean },
    select: { id: true, doctorando: { select: { id: true } } },
  });
  if (user) {
    return {
      userId: user.id,
      doctorandoId: user.doctorando?.id || null,
      notifyUserId: user.id,
    };
  }

  // 2. Coincidencia directa por Doctorando.id (ej. "doc_1", "doc_100", UUID directo)
  const docDirect = await prisma.doctorando.findUnique({
    where: { id: clean },
    select: { id: true, userId: true },
  });
  if (docDirect) {
    return {
      userId: docDirect.userId || null,
      doctorandoId: docDirect.id,
      notifyUserId: docDirect.userId || null,
    };
  }

  // 3. Fallback: prefijo sintético "doc_<uuid>" generado por getUsers()
  if (clean.startsWith("doc_")) {
    const strippedId = clean.slice(4);
    const docStripped = await prisma.doctorando.findUnique({
      where: { id: strippedId },
      select: { id: true, userId: true },
    });
    if (docStripped) {
      return {
        userId: docStripped.userId || null,
        doctorandoId: docStripped.id,
        notifyUserId: docStripped.userId || null,
      };
    }
  }

  return null;
}

export async function addAppointmentParticipant(
  appointmentId: number,
  target: ResolvedParticipantTarget,
  addedBy: string | null
): Promise<void> {
  if (!target.userId && !target.doctorandoId) return;

  await prisma.$executeRaw`
    INSERT INTO "appointment_participants" ("appointmentId", "userId", "doctorandoId", "addedBy", "addedAt")
    VALUES (${appointmentId}, ${target.userId}, ${target.doctorandoId}, ${addedBy}, NOW())
    ON CONFLICT DO NOTHING
  `;
}

export async function removeAppointmentParticipant(
  appointmentId: number,
  rawParticipantId: string
): Promise<void> {
  const clean = String(rawParticipantId || "").trim();
  if (!clean) return;

  // Resolver también el par (userId, doctorandoId) por si la fila fue creada antes de activar cuenta
  const resolved = await resolveParticipantTarget(clean);
  const userIdMatch = resolved?.userId || clean;
  const docIdMatch = resolved?.doctorandoId || clean;
  const strippedId = clean.startsWith("doc_") ? clean.slice(4) : clean;

  await prisma.$executeRaw`
    DELETE FROM "appointment_participants"
    WHERE "appointmentId" = ${appointmentId}
      AND (
        "userId" = ${userIdMatch}
        OR "doctorandoId" = ${docIdMatch}
        OR "doctorandoId" = ${clean}
        OR "doctorandoId" = ${strippedId}
      )
  `;
}

/**
 * Reemplaza atómicamente la lista de acompañantes de una cita en una sola transacción.
 */
export async function syncAppointmentParticipants(
  appointmentId: number,
  targets: ResolvedParticipantTarget[],
  addedBy: string | null
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      DELETE FROM "appointment_participants"
      WHERE "appointmentId" = ${appointmentId}
    `;

    for (const target of targets) {
      if (!target.userId && !target.doctorandoId) continue;
      await tx.$executeRaw`
        INSERT INTO "appointment_participants" ("appointmentId", "userId", "doctorandoId", "addedBy", "addedAt")
        VALUES (${appointmentId}, ${target.userId}, ${target.doctorandoId}, ${addedBy}, NOW())
        ON CONFLICT DO NOTHING
      `;
    }
  });
}
