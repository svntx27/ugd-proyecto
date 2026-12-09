import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";
import { invalidateSystemStatusCache } from "../lib/system-status";
import { sseManager } from "../lib/sse";
import {
  buildAuditSnapshot,
  generateFullSqlBackup,
  generateSchemaSql,
  type BackupActor,
} from "../lib/database-backup.helper";

const PDF_SIGNER_DEFAULTS: Record<string, string> = {
  pdf_signer_mode: "directory",
  pdf_signer_rep_id: "",
  pdf_signer_condition: "TITULAR",
  pdf_signer_custom_name: "",
  pdf_signer_custom_title: "Dirección General de Posgrado",
};

const VALID_SIGNER_MODES = new Set(["directory", "custom", "generic"]);
const VALID_SIGNER_CONDITIONS = new Set(["TITULAR", "SUBROGANTE", "ENCARGADO"]);

function isPdfSignerKey(key: string): boolean {
  return key.startsWith("pdf_signer_");
}

function canManagePdfSigner(roleCode?: string): boolean {
  return roleCode === "DESARROLLADOR" || roleCode === "DIRECTOR";
}

function normalizeSettingValue(key: string, rawValue: unknown): string {
  const strVal = String(rawValue ?? "").trim();
  if (key === "pdf_signer_mode") {
    return VALID_SIGNER_MODES.has(strVal) ? strVal : "directory";
  }
  if (key === "pdf_signer_condition") {
    return VALID_SIGNER_CONDITIONS.has(strVal) ? strVal : "TITULAR";
  }
  return String(rawValue ?? "");
}

function buildSettingsMap(list: Array<{ key: string; value: string }>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of list) {
    if (item?.key) map[item.key] = item.value;
  }
  return map;
}

export async function getSettings(req: Request, res: Response): Promise<void> {
  try {
    const settings = await prisma.systemSetting.findMany();
    res.json(settings);
  } catch (error) {
    console.error("Error al obtener configuraciones:", error);
    res.status(500).json({ error: "Error interno al obtener configuraciones del sistema" });
  }
}

export async function updateSetting(req: Request, res: Response): Promise<void> {
  const { key, value, description } = req.body;

  if (!key || value === undefined) {
    res.status(400).json({ error: "Se requieren 'key' y 'value'" });
    return;
  }

  const settingKey = String(key);
  const userRole = (req as AuthenticatedRequest).user?.role.code;

  // Restricción exclusiva: Solo el rol DESARROLLADOR puede activar/desactivar el modo lockdown
  if (settingKey === "system_status" && value === "lockdown") {
    if (userRole !== "DESARROLLADOR") {
      res.status(403).json({ error: "Acceso denegado: El modo Mantenimiento Crítico es exclusivo del rol Desarrollador." });
      return;
    }
  }

  // Restricción de Autoridad Firmante PDF: Exclusivo para DESARROLLADOR y DIRECTOR
  if (isPdfSignerKey(settingKey) && !canManagePdfSigner(userRole)) {
    res.status(403).json({
      error: "Acceso denegado: Solo Dirección UGD o Desarrollador pueden modificar la Autoridad Firmante de documentos oficiales.",
    });
    return;
  }

  const normalizedValue = normalizeSettingValue(settingKey, value);

  try {
    const setting = await prisma.systemSetting.upsert({
      where: { key: settingKey },
      update: {
        value: normalizedValue,
        description: description ? String(description) : undefined,
      },
      create: {
        key: settingKey,
        value: normalizedValue,
        description: description ? String(description) : undefined,
      },
    });

    if (key === "system_status") {
      invalidateSystemStatusCache();
    }

    const allSettings = await prisma.systemSetting.findMany();
    const settingsMap = buildSettingsMap(allSettings);
    sseManager.broadcast("system:settings-updated", settingsMap);

    if (key === "system_status" && String(value) === "lockdown") {
      sseManager.broadcastExceptRole(
        "DESARROLLADOR",
        "system:lockdown",
        {
          code: "PLATFORM_LOCKDOWN",
          status: "lockdown",
          timestamp: new Date().toISOString(),
        },
        250
      );
    }

    res.json(setting);
  } catch (error) {
    console.error("Error al actualizar configuración:", error);
    res.status(500).json({ error: "Error interno al actualizar configuración" });
  }
}

export async function bulkUpdateSettings(req: Request, res: Response): Promise<void> {
  const { settings } = req.body;

  if (!settings || typeof settings !== "object") {
    res.status(400).json({ error: "Se requiere un objeto 'settings'" });
    return;
  }

  const userRole = (req as AuthenticatedRequest).user?.role.code;

  // Restricción exclusiva: Solo el rol DESARROLLADOR puede activar/desactivar el modo lockdown
  if (settings.system_status === "lockdown") {
    if (userRole !== "DESARROLLADOR") {
      res.status(403).json({ error: "Acceso denegado: El modo Mantenimiento Crítico es exclusivo del rol Desarrollador." });
      return;
    }
  }

  try {
    let keys = Object.keys(settings);

    // Verificar si un rol no autorizado intenta alterar las claves de Autoridad Firmante PDF
    if (!canManagePdfSigner(userRole)) {
      const incomingSignerKeys = keys.filter(isPdfSignerKey);
      if (incomingSignerKeys.length > 0) {
        const existingSignerSettings = await prisma.systemSetting.findMany({
          where: { key: { in: incomingSignerKeys } },
        });
        const existingMap = buildSettingsMap(existingSignerSettings);

        const attemptedChange = incomingSignerKeys.some((k) => {
          const incomingVal = normalizeSettingValue(k, settings[k]);
          const currentVal = existingMap[k] ?? PDF_SIGNER_DEFAULTS[k] ?? "";
          return incomingVal !== currentVal;
        });

        if (attemptedChange) {
          res.status(403).json({
            error: "Acceso denegado: Solo Dirección UGD o Desarrollador pueden modificar la Autoridad Firmante de documentos oficiales.",
          });
          return;
        }

        // Si los valores coinciden (no fueron tocados por el analista), omitirlos del upsert
        keys = keys.filter((k) => !isPdfSignerKey(k));
      }
    }

    const updates = keys.map((key) => {
      const normalizedVal = normalizeSettingValue(key, settings[key]);
      return prisma.systemSetting.upsert({
        where: { key },
        update: { value: normalizedVal },
        create: { key, value: normalizedVal },
      });
    });

    await prisma.$transaction(updates);

    if ("system_status" in settings) {
      invalidateSystemStatusCache();
    }

    const allSettings = await prisma.systemSetting.findMany();
    const settingsMap = buildSettingsMap(allSettings);
    sseManager.broadcast("system:settings-updated", settingsMap);

    if (String(settings.system_status) === "lockdown") {
      sseManager.broadcastExceptRole(
        "DESARROLLADOR",
        "system:lockdown",
        {
          code: "PLATFORM_LOCKDOWN",
          status: "lockdown",
          timestamp: new Date().toISOString(),
        },
        250
      );
    }

    res.json(allSettings);
  } catch (error) {
    console.error("Error al actualizar configuraciones masivamente:", error);
    res.status(500).json({ error: "Error interno al guardar configuraciones" });
  }
}

async function verifyDeveloperPassword(
  req: AuthenticatedRequest,
  res: Response
): Promise<BackupActor | null> {
  const { password } = req.body ?? {};

  if (!password) {
    res.status(400).json({ error: "Se requiere la contraseña para autorizar esta descarga." });
    return null;
  }

  if (!req.user || !req.user.id) {
    res.status(401).json({ error: "Usuario no autenticado." });
    return null;
  }

  const currentAdmin = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { role: { select: { code: true } } },
  });

  if (!currentAdmin) {
    res.status(404).json({ error: "Usuario administrador no encontrado." });
    return null;
  }

  const isPasswordValid = await bcrypt.compare(String(password), currentAdmin.password);
  if (!isPasswordValid) {
    res.status(401).json({ error: "Contraseña incorrecta. Autorización denegada." });
    return null;
  }

  return {
    id: currentAdmin.id,
    name: currentAdmin.name,
    email: currentAdmin.email,
    roleCode: currentAdmin.role?.code || req.user.role?.code || "DESARROLLADOR",
  };
}

export async function exportDatabaseBackup(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const actor = await verifyDeveloperPassword(req, res);
    if (!actor) return;

    // Extraer todos los datos de la base de datos
    const [users, roles, permissions, rolePermissions, representatives, appointments, settings] = await Promise.all([
      prisma.user.findMany({ select: { id: true, name: true, email: true, userType: true, roleId: true, isActive: true, createdAt: true, updatedAt: true } }),
      prisma.role.findMany(),
      prisma.permission.findMany(),
      prisma.rolePermission.findMany(),
      prisma.representative.findMany(),
      prisma.appointment.findMany(),
      prisma.systemSetting.findMany(),
    ]);

    const backupData = {
      system: "Sistema de Agendamiento Presencial - Unidad de Gestión de Doctorados (UGD)",
      institution: "Universidad Central del Ecuador (UCE)",
      exportedAt: new Date().toISOString(),
      exportedBy: {
        id: actor.id,
        name: actor.name,
        email: actor.email,
      },
      counts: {
        users: users.length,
        roles: roles.length,
        permissions: permissions.length,
        representatives: representatives.length,
        appointments: appointments.length,
        settings: settings.length,
      },
      data: {
        users,
        roles,
        permissions,
        rolePermissions,
        representatives,
        appointments,
        settings,
      },
    };

    const dateStr = new Date().toISOString().split("T")[0];
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="UGD_Database_Backup_${dateStr}.json"`);
    res.send(JSON.stringify(backupData, null, 2));
  } catch (error) {
    console.error("Error al exportar respaldo de la DB:", error);
    res.status(500).json({ error: "Error interno al generar respaldo de la base de datos." });
  }
}

export async function exportDatabaseSqlBackup(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const actor = await verifyDeveloperPassword(req, res);
    if (!actor) return;

    const includePasswordHashes = req.body?.includePasswordHashes !== false;
    const sqlDump = await generateFullSqlBackup(prisma, actor, { includePasswordHashes });

    const dateStr = new Date().toISOString().split("T")[0];
    const suffix = includePasswordHashes ? "Full" : "Sanitized";
    res.setHeader("Content-Type", "application/sql; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="UGD_Database_Backup_${suffix}_${dateStr}.sql"`);
    res.send(sqlDump);
  } catch (error) {
    console.error("Error al exportar respaldo SQL de la DB:", error);
    res.status(500).json({ error: "Error interno al generar respaldo SQL de la base de datos." });
  }
}

export async function exportDatabaseSchemaSql(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const actor = await verifyDeveloperPassword(req, res);
    if (!actor) return;

    const schemaSql = await generateSchemaSql(prisma, actor);

    const dateStr = new Date().toISOString().split("T")[0];
    res.setHeader("Content-Type", "application/sql; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="UGD_Database_Schema_${dateStr}.sql"`);
    res.send(schemaSql);
  } catch (error) {
    console.error("Error al exportar schema SQL de la DB:", error);
    res.status(500).json({ error: "Error interno al generar el schema SQL de las tablas." });
  }
}

export async function exportSystemAuditSnapshot(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const actor = await verifyDeveloperPassword(req, res);
    if (!actor) return;

    const snapshot = await buildAuditSnapshot(prisma, actor);
    res.json(snapshot);
  } catch (error) {
    console.error("Error al generar snapshot de auditoría del sistema:", error);
    res.status(500).json({ error: "Error interno al recopilar información para el reporte de auditoría." });
  }
}
