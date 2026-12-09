import { Router } from "express";
import {
  getSettings,
  updateSetting,
  bulkUpdateSettings,
  exportDatabaseBackup,
  exportDatabaseSqlBackup,
  exportDatabaseSchemaSql,
  exportSystemAuditSnapshot,
} from "../controllers/settings.controller";
import { authenticateToken, requireRole } from "../middleware/auth.middleware";

const router = Router();

router.get("/", getSettings);

router.post(
  "/",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"),
  updateSetting
);

router.put(
  "/",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"),
  updateSetting
);

router.post(
  "/bulk",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"),
  bulkUpdateSettings
);

router.post(
  "/backup",
  authenticateToken,
  requireRole("DESARROLLADOR"),
  exportDatabaseBackup
);

router.post(
  "/backup/sql",
  authenticateToken,
  requireRole("DESARROLLADOR"),
  exportDatabaseSqlBackup
);

router.post(
  "/backup/schema",
  authenticateToken,
  requireRole("DESARROLLADOR"),
  exportDatabaseSchemaSql
);

router.post(
  "/audit-snapshot",
  authenticateToken,
  requireRole("DESARROLLADOR"),
  exportSystemAuditSnapshot
);

export default router;
