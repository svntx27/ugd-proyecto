import { Router } from "express";
import {
  listRepresentatives,
  getAvailability,
  createRepresentative,
  updateRepresentative,
  deleteRepresentative,
} from "../controllers/representatives.controller";
import { authenticateToken, requireRole } from "../middleware/auth.middleware";

const router = Router();

// Representantes UGD (Públicos / Autenticados)
router.get("/", listRepresentatives);
router.get("/disponibilidad", getAvailability);

// Gestión Administrativa de Representantes UGD (exclusivo DESARROLLADOR y DIRECTOR)
router.post(
  "/",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR"),
  createRepresentative
);
router.put(
  "/:id",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR"),
  updateRepresentative
);
router.delete(
  "/:id",
  authenticateToken,
  requireRole("DESARROLLADOR", "DIRECTOR"),
  deleteRepresentative
);

export default router;
