import { sseManager } from "../lib/sse";
import type { Response } from "express";
import { prisma } from "../lib/prisma";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";
import { VALID_TIME_SLOTS } from "./representatives.controller";
import { getSystemStatus } from "../lib/system-status";
import { computeAppointmentStatus, isAppointmentPast } from "../lib/appointment-status";
import {
  addAppointmentParticipant,
  getParticipantAppointmentIdsForUser,
  getParticipantsByAppointmentIds,
  isUserParticipantInAppointment,
  removeAppointmentParticipant,
  resolveParticipantTarget,
  syncAppointmentParticipants,
  type ResolvedParticipantTarget,
} from "../lib/appointment-participants.helper";

export async function createAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "No autenticado" });
      return;
    }

    const isStaff = ["DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"].includes(req.user?.role?.code || "");
    if (!isStaff) {
      const currentSystemStatus = await getSystemStatus();
      if (currentSystemStatus === "offline" || currentSystemStatus === "lockdown") {
        res.status(503).json({
          code: currentSystemStatus === "lockdown" ? "PLATFORM_LOCKDOWN" : "SERVICE_OFFLINE",
          error: "El agendamiento de citas presenciales se encuentra suspendido temporalmente por la UGD.",
        });
        return;
      }
    }

    const { representative_id, lab_id, fecha, horas, materia } = req.body;
    const repId = representative_id || lab_id;

    if (!repId || !fecha || !horas || !Array.isArray(horas) || horas.length === 0 || !materia) {
      res.status(400).json({ error: "Todos los campos (representative_id, fecha, horas, materia) son requeridos" });
      return;
    }

    const slotsToBook: string[] = horas.map((h: any) => {
      if (typeof h === "string") return h;
      const hourNum = Number(h);
      return `${String(hourNum).padStart(2, "0")}:00`;
    });

    const invalidSlots = slotsToBook.filter((s) => !VALID_TIME_SLOTS.includes(s));
    if (invalidSlots.length > 0) {
      res.status(400).json({ error: `Horarios no válidos: ${invalidSlots.join(", ")}` });
      return;
    }

    const nowStr = new Date().toLocaleString("en-US", { timeZone: "America/Guayaquil" });
    const now = new Date(nowStr);
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayDateStr = `${year}-${month}-${day}`;

    if (String(fecha) < todayDateStr) {
      res.status(400).json({ error: "No se pueden agendar citas en fechas pasadas." });
      return;
    }

    if (String(fecha) === todayDateStr) {
      const currentTotalMin = now.getHours() * 60 + now.getMinutes();
      const pastSlots = slotsToBook.filter((s) => {
        const [sh, sm] = s.split(":").map(Number);
        const slotTotalMin = (sh || 0) * 60 + (sm || 0);
        return slotTotalMin <= currentTotalMin;
      });

      if (pastSlots.length > 0) {
        res.status(400).json({ error: `No se pueden agendar citas en horarios pasados: ${pastSlots.join(", ")}` });
        return;
      }
    }

    const repIdNum = Number(repId);

    const targetRep = await prisma.representative.findUnique({
      where: { id: repIdNum },
      include: { user: true },
    });

    if (!targetRep) {
      res.status(404).json({ error: "Representante UGD no encontrado" });
      return;
    }

    // Para agendamiento estudiantil/público: verificar que el asesor no esté pausado
    if (!isStaff) {
      if (targetRep.status === "pausado" || targetRep.status === "inactivo") {
        res.status(400).json({ error: "Este asesor no se encuentra disponible para agendamiento directo en este momento." });
        return;
      }
    }

    if (targetRep.user && !targetRep.user.isActive) {
      res.status(400).json({ error: "El asesor seleccionado no cuenta con una cuenta activa en la plataforma." });
      return;
    }

    const existing = await prisma.appointment.findMany({
      where: {
        representativeId: repIdNum,
        date: String(fecha),
        startTime: { in: slotsToBook },
        status: "activa",
      },
    });

    if (existing.length > 0) {
      res.status(409).json({ error: "Uno o varios de los horarios seleccionados ya están ocupados para este representante UGD." });
      return;
    }

    const createdAppointments = await prisma.$transaction(
      slotsToBook.map((slot: string) => {
        const hourPart = slot.split(":")[0] || "08";
        const startHourInt = parseInt(hourPart);
        return prisma.appointment.create({
          data: {
            representativeId: repIdNum,
            userId,
            date: String(fecha),
            startTime: slot,
            startHour: startHourInt,
            subject: String(materia),
            status: "activa",
          },
          include: {
            representative: true,
            user: true,
          },
        });
      })
    );

    const formatted = createdAppointments.map((a: any) => ({
      id: a.id,
      user_id: a.userId,
      user_nombre: a.user?.name || req.user?.name,
      user_email: a.user?.email || req.user?.email,
      usuario_nombre: a.user?.name || req.user?.name,
      usuario_email: a.user?.email || req.user?.email,
      representative_id: a.representativeId,
      lab_id: a.representativeId,
      representative_nombre: a.representative.name,
      lab_nombre: a.representative.name,
      fecha: a.date,
      hora_inicio: a.startTime,
      start_time: a.startTime,
      materia: a.subject,
      estado: a.status,
      created_at: a.createdAt,
    }));

    // Tiempo real: detalle al personal UGD y solo el aviso al doctorando que agendó
    sseManager.emitAppointmentEvent("appointment:created", formatted, userId, formatted.map((a) => a.id));

    res.status(201).json(formatted);
  } catch (error: any) {
    console.error("Error al crear cita UGD:", error);
    if (error.code === "P2002") {
      res.status(409).json({ error: "Uno o varios horarios seleccionados ya se encuentran ocupados para este representante UGD." });
      return;
    }
    res.status(500).json({ error: "Error interno del servidor al procesar la cita" });
  }
}

export async function getUserAppointments(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "No autenticado" });
      return;
    }

    const linkedDoc = await prisma.doctorando.findUnique({
      where: { userId },
      select: { id: true },
    });
    const participantApptIds = await getParticipantAppointmentIdsForUser(userId, linkedDoc?.id);

    const rawAppointments = await prisma.appointment.findMany({
      where:
        participantApptIds.length > 0
          ? { OR: [{ userId }, { id: { in: participantApptIds } }] }
          : { userId },
      include: {
        representative: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: "desc" }, { startTime: "desc" }],
    });

    const participantsMap = await getParticipantsByAppointmentIds(rawAppointments.map((a) => a.id));

    const formatted = rawAppointments.map((a) => {
      const startTimeStr = String(a.startTime || `${a.startHour}:00`);
      const status = computeAppointmentStatus(a.date, a.startTime, a.startHour);
      const participants = participantsMap.get(a.id) || [];

      return {
        id: a.id,
        user_id: a.userId,
        usuario_nombre: a.user?.name || null,
        usuario_email: a.user?.email || null,
        representative_id: a.representativeId,
        lab_id: a.representativeId,
        representative_nombre: a.representative.name,
        representative_cargo: a.representative.title,
        representative_title: a.representative.title,
        lab_nombre: a.representative.name,
        fecha: a.date,
        hora_inicio: startTimeStr,
        start_time: startTimeStr,
        materia: a.subject,
        notes: a.notes,
        attended_by: a.attendedBy,
        attended_at: a.attendedAt,
        notes_updated_by: a.notesUpdatedBy || null,
        notes_updated_at: a.notesUpdatedAt || null,
        estado: status,
        is_group_appointment: participants.length > 0,
        participation_role: a.userId === userId ? "TITULAR" : "ACOMPANANTE",
        participants,
        created_at: a.createdAt,
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error("Error al obtener citas UGD del usuario:", error);
    res.status(500).json({ error: "Error interno al obtener citas" });
  }
}

export async function cancelAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      res.status(401).json({ error: "No autenticado" });
      return;
    }

    const apptId = Number(id);
    const appointment = await prisma.appointment.findUnique({
      where: { id: apptId },
    });

    if (!appointment) {
      res.status(404).json({ error: "Cita no encontrada o no autorizada" });
      return;
    }

    if (appointment.userId !== userId) {
      const linkedDoc = await prisma.doctorando.findUnique({
        where: { userId },
        select: { id: true },
      });
      const isParticipant = await isUserParticipantInAppointment(apptId, userId, linkedDoc?.id);
      if (isParticipant) {
        res.status(403).json({
          error: "Solo el solicitante titular o personal UGD puede cancelar esta cita grupal.",
        });
        return;
      }
      res.status(404).json({ error: "Cita no encontrada o no autorizada" });
      return;
    }

    await prisma.appointment.delete({
      where: { id: apptId },
    });

    sseManager.emitAppointmentEvent("appointment:cancelled", { id: apptId }, userId, [apptId]);

    res.json({ message: "Cita cancelada correctamente" });
  } catch (error) {
    console.error("Error al cancelar cita:", error);
    res.status(500).json({ error: "Error interno al cancelar la cita" });
  }
}

export async function getAllAppointmentsAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rawAppointments = await prisma.appointment.findMany({
      include: {
        representative: true,
        user: {
          include: {
            doctorando: true,
          },
        },
      },
      orderBy: [{ date: "desc" }, { startTime: "desc" }],
    });

    const participantsMap = await getParticipantsByAppointmentIds(rawAppointments.map((a) => a.id));

    const formatted = rawAppointments.map((a) => {
      const startTimeStr = String(a.startTime || `${a.startHour}:00`);
      const status = computeAppointmentStatus(a.date, a.startTime, a.startHour);
      const participants = participantsMap.get(a.id) || [];

      return {
        id: a.id,
        representative_id: a.representativeId,
        lab_id: a.representativeId,
        representative_nombre: a.representative.name,
        lab_nombre: a.representative.name,
        user_id: a.userId,
        usuario_nombre: a.user.name,
        usuario_email: a.user.email,
        usuario_cedula: a.user.doctorando?.cedula || null,
        fecha: a.date,
        hora_inicio: startTimeStr,
        start_time: startTimeStr,
        materia: a.subject,
        notes: a.notes || null,
        attended_by: a.attendedBy || null,
        attended_at: a.attendedAt || null,
        notes_updated_by: a.notesUpdatedBy || null,
        notes_updated_at: a.notesUpdatedAt || null,
        estado: status,
        is_group_appointment: participants.length > 0,
        participants,
        created_at: a.createdAt,
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error("Error al obtener todas las citas (admin):", error);
    res.status(500).json({ error: "Error interno al obtener citas" });
  }
}

export async function adminCancelAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const apptId = Number(id);

    const existing = await prisma.appointment.findUnique({
      where: { id: apptId },
    });

    if (!existing) {
      res.status(404).json({ error: "Cita no encontrada" });
      return;
    }

    if (isAppointmentPast(existing.date, existing.startTime, existing.startHour)) {
      res.status(400).json({ error: "No es posible cancelar una cita que ya ha finalizado." });
      return;
    }

    await prisma.appointment.delete({
      where: { id: apptId },
    });

    sseManager.emitAppointmentEvent("appointment:cancelled", { id: apptId }, existing.userId, [apptId]);

    res.json({ message: "Cita eliminada por administración correctamente" });
  } catch (error) {
    console.error("Error al cancelar cita (admin):", error);
    res.status(404).json({ error: "Cita no encontrada" });
  }
}

export async function adminRescheduleAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { fecha, hora_inicio, representative_id, representativeId, lab_id } = req.body;

    if (!fecha || hora_inicio === undefined) {
      res.status(400).json({ error: "Faltan parámetros 'fecha' o 'hora_inicio'" });
      return;
    }

    const apptId = Number(id);

    const existing = await prisma.appointment.findUnique({
      where: { id: apptId },
      include: { representative: true },
    });

    if (!existing) {
      res.status(404).json({ error: "Cita no encontrada" });
      return;
    }

    if (existing.status === "cancelada") {
      res.status(400).json({ error: "No es posible reagendar una cita que ha sido cancelada." });
      return;
    }

    if (isAppointmentPast(existing.date, existing.startTime, existing.startHour)) {
      res.status(400).json({ error: "No es posible reagendar una cita que ya ha finalizado." });
      return;
    }

    const slotStr = typeof hora_inicio === "string" ? hora_inicio : `${String(hora_inicio).padStart(2, "0")}:00`;
    const hourPart = slotStr.split(":")[0] || "08";
    const startHourInt = parseInt(hourPart);

    // Determinar si se solicita reasignación / delegación interna de asesor
    const rawTargetRepId = representative_id ?? representativeId ?? lab_id;
    const targetRepId = rawTargetRepId !== undefined && rawTargetRepId !== null
      ? Number(rawTargetRepId)
      : existing.representativeId;

    if (targetRepId !== existing.representativeId) {
      const targetRep = await prisma.representative.findUnique({
        where: { id: targetRepId },
        include: { user: true },
      });

      if (!targetRep) {
        res.status(404).json({ error: "El representante de destino no fue encontrado." });
        return;
      }

      // Si la cuenta institucional del usuario está explícitamente bloqueada, no permitir asignación
      if (targetRep.user && !targetRep.user.isActive) {
        res.status(400).json({ error: "No se puede delegar la cita a un usuario cuya cuenta está bloqueada." });
        return;
      }
      // NOTA: Si el asesor tiene status === "pausado" (por ejemplo, el Director UGD),
      // la asignación administrativa interna SÍ es válida y permitida por diseño.
    }

    // Verificar si el horario solicitado ya está ocupado para el representante destino
    const conflict = await prisma.appointment.findFirst({
      where: {
        representativeId: targetRepId,
        date: String(fecha),
        startTime: String(slotStr),
        status: "activa",
        id: { not: apptId },
      },
    });

    if (conflict) {
      res.status(409).json({ error: "El asesor seleccionado ya cuenta con una cita agendada en esa fecha y horario." });
      return;
    }

    const updated = await prisma.appointment.update({
      where: { id: apptId },
      data: {
        representativeId: targetRepId,
        date: String(fecha),
        startTime: String(slotStr),
        startHour: startHourInt,
      },
      include: {
        representative: true,
        // Sin la contraseña: este registro viaja en la respuesta y en el evento en tiempo real
        user: { select: { id: true, name: true, email: true } },
      },
    });

    sseManager.emitAppointmentEvent("appointment:rescheduled", {
      id: apptId,
      fecha,
      hora_inicio: slotStr,
      representative_id: targetRepId,
      representative_nombre: updated.representative.name,
      appointment: updated,
    }, existing.userId, [apptId]);

    res.json({
      message: targetRepId !== existing.representativeId
        ? `Cita delegada y reagendada exitosamente con ${updated.representative.name}`
        : "Cita UGD reagendada con éxito",
      appointment: updated,
    });
  } catch (error: any) {
    console.error("Error al reagendar cita UGD:", error);
    if (error.code === "P2002") {
      res.status(409).json({ error: "El horario solicitado ya se encuentra ocupado para este representante UGD." });
      return;
    }
    res.status(500).json({ error: "Error interno al reagendar cita" });
  }
}

export async function updateAppointmentDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { notes, attendedBy } = req.body;
    const apptId = Number(id);

    if (isNaN(apptId)) {
      res.status(400).json({ error: "ID de cita no válido" });
      return;
    }

    const existing = await prisma.appointment.findUnique({
      where: { id: apptId },
    });

    if (!existing) {
      res.status(404).json({ error: "Cita no encontrada" });
      return;
    }

    // El responsable SIEMPRE se toma de la sesión autenticada (evita suplantación de identidad)
    const currentUserFullName = req.user?.name || "Personal Técnico UGD";
    const isFirstTimeNote = !existing.notes || !existing.attendedBy;

    const updated = await prisma.appointment.update({
      where: { id: apptId },
      data: {
        notes: typeof notes === "string" ? notes.trim() : notes,
        ...(isFirstTimeNote
          ? {
              attendedBy: currentUserFullName,
              attendedAt: new Date(),
              notesUpdatedBy: null,
              notesUpdatedAt: null,
            }
          : {
              notesUpdatedBy: currentUserFullName,
              notesUpdatedAt: new Date(),
            }),
      },
      include: {
        representative: true,
        user: {
          include: { doctorando: true },
        },
      },
    });

    sseManager.emitAppointmentEvent("appointment:updated", {
      id: updated.id,
      notes: updated.notes,
      attendedBy: updated.attendedBy,
      attendedAt: updated.attendedAt,
      notesUpdatedBy: updated.notesUpdatedBy,
      notesUpdatedAt: updated.notesUpdatedAt,
    }, existing.userId, [updated.id]);

    res.json({
      message: isFirstTimeNote
        ? "Acuerdos y notas de cita registrados correctamente"
        : "Acuerdos y notas de cita actualizados correctamente",
      appointment: {
        id: updated.id,
        notes: updated.notes,
        attended_by: updated.attendedBy,
        attended_at: updated.attendedAt,
        notes_updated_by: updated.notesUpdatedBy,
        notes_updated_at: updated.notesUpdatedAt,
        representative_nombre: updated.representative.name,
        usuario_nombre: updated.user.name,
        usuario_cedula: updated.user.doctorando?.cedula || null,
      },
    });
  } catch (error) {
    console.error("Error al actualizar notas/detalles de la cita:", error);
    res.status(500).json({ error: "Error interno al guardar detalles de la cita" });
  }
}

export async function addParticipantToAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const apptId = Number(req.params.id);
    const rawTargetId = String(req.body?.userId || req.body?.user_id || req.body?.participantId || "").trim();

    if (isNaN(apptId) || !rawTargetId) {
      res.status(400).json({ error: "Se requiere un ID de cita válido y el identificador del doctorando." });
      return;
    }

    const [appointment, target] = await Promise.all([
      prisma.appointment.findUnique({ where: { id: apptId } }),
      resolveParticipantTarget(rawTargetId),
    ]);

    if (!appointment) {
      res.status(404).json({ error: "Cita no encontrada." });
      return;
    }

    if (!target) {
      res.status(404).json({ error: "El doctorando seleccionado no fue encontrado." });
      return;
    }

    if (target.userId && appointment.userId === target.userId) {
      res.status(400).json({ error: "Este estudiante ya es el solicitante titular de la cita." });
      return;
    }

    const addedBy = req.user?.name || "Personal Técnico UGD";
    await addAppointmentParticipant(apptId, target, addedBy);

    const participantsMap = await getParticipantsByAppointmentIds([apptId]);
    const participants = participantsMap.get(apptId) || [];

    sseManager.emitAppointmentEvent(
      "appointment:updated",
      { id: apptId, participants, is_group_appointment: participants.length > 0 },
      target.notifyUserId || appointment.userId,
      [apptId]
    );

    res.status(201).json({
      message: "Acompañante agregado a la reunión correctamente.",
      participants,
      is_group_appointment: participants.length > 0,
    });
  } catch (error) {
    console.error("Error al agregar acompañante a la cita:", error);
    res.status(500).json({ error: "Error interno al agregar acompañante a la cita." });
  }
}

export async function syncAppointmentParticipantsController(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const apptId = Number(req.params.id);
    const rawIds = req.body?.participantIds;

    if (isNaN(apptId) || !Array.isArray(rawIds)) {
      res.status(400).json({ error: "Se requiere un ID de cita válido y el arreglo 'participantIds'." });
      return;
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: apptId },
      include: { user: { select: { id: true, doctorando: { select: { id: true } } } } },
    });

    if (!appointment) {
      res.status(404).json({ error: "Cita no encontrada." });
      return;
    }

    const titularUserId = appointment.userId;
    const titularDocId = appointment.user?.doctorando?.id || null;

    const uniqueRawIds = Array.from(new Set(rawIds.map((x: unknown) => String(x || "").trim()).filter(Boolean)));
    const resolvedList = await Promise.all(uniqueRawIds.map((rid) => resolveParticipantTarget(rid)));

    const seenKeys = new Set<string>();
    const validTargets: ResolvedParticipantTarget[] = [];

    for (const target of resolvedList) {
      if (!target) continue;
      if (target.userId && target.userId === titularUserId) continue;
      if (target.doctorandoId && titularDocId && target.doctorandoId === titularDocId) continue;

      const dedupeKey = target.userId ? `u:${target.userId}` : `d:${target.doctorandoId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      validTargets.push(target);
    }

    if (uniqueRawIds.length > 0 && validTargets.length === 0) {
      res.status(400).json({
        error: "No se pudo vincular ninguno de los doctorandos seleccionados. Verifica que existan en el padrón.",
      });
      return;
    }

    const addedBy = req.user?.name || "Personal Técnico UGD";
    await syncAppointmentParticipants(apptId, validTargets, addedBy);

    const participantsMap = await getParticipantsByAppointmentIds([apptId]);
    const participants = participantsMap.get(apptId) || [];

    sseManager.emitAppointmentEvent(
      "appointment:updated",
      { id: apptId, participants, is_group_appointment: participants.length > 0 },
      appointment.userId,
      [apptId]
    );

    res.json({
      message:
        participants.length > 0
          ? `Lista de acompañantes actualizada (${participants.length} ${participants.length === 1 ? "participante" : "participantes"}).`
          : "La cita volvió a modalidad individual (sin acompañantes).",
      participants,
      is_group_appointment: participants.length > 0,
    });
  } catch (error) {
    console.error("Error al sincronizar acompañantes de la cita:", error);
    res.status(500).json({ error: "Error interno al guardar la lista de acompañantes." });
  }
}

export async function removeParticipantFromAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const apptId = Number(req.params.id);
    const targetUserId = String(req.params.userId || "").trim();

    if (isNaN(apptId) || !targetUserId) {
      res.status(400).json({ error: "Parámetros de cita o participante no válidos." });
      return;
    }

    const appointment = await prisma.appointment.findUnique({ where: { id: apptId } });
    if (!appointment) {
      res.status(404).json({ error: "Cita no encontrada." });
      return;
    }

    await removeAppointmentParticipant(apptId, targetUserId);

    const participantsMap = await getParticipantsByAppointmentIds([apptId]);
    const participants = participantsMap.get(apptId) || [];

    sseManager.emitAppointmentEvent(
      "appointment:updated",
      { id: apptId, participants, is_group_appointment: participants.length > 0 },
      targetUserId,
      [apptId]
    );

    res.json({
      message: "Acompañante retirado de la cita correctamente.",
      participants,
      is_group_appointment: participants.length > 0,
    });
  } catch (error) {
    console.error("Error al retirar acompañante de la cita:", error);
    res.status(500).json({ error: "Error interno al retirar acompañante de la cita." });
  }
}
