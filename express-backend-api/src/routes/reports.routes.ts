import { Router } from "express";
import { authenticateToken, requireRole } from "../middleware/auth.middleware";
import { getDoctorandosReport } from "../controllers/reports.controller";

const router = Router();

// Todas las rutas de reportes requieren autenticación y perfil administrativo UGD
router.use(authenticateToken);
router.use(
  requireRole(
    "DESARROLLADOR",
    "DIRECTOR",
    "ANALISTA_PROCESOS",
    "ANALISTA_TECNICO"
  )
);

/**
 * GET /api/reports/doctorandos
 * Retorna el listado consolidado de doctorandos con datos académicos y de expediente
 */
router.get("/doctorandos", getDoctorandosReport);

export default router;
