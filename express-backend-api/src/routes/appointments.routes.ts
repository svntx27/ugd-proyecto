import { Router } from "express";
import {
  createAppointment,
  getUserAppointments,
  cancelAppointment,
  getAllAppointmentsAdmin,
  adminCancelAppointment,
  adminRescheduleAppointment,
  updateAppointmentDetails,
  addParticipantToAppointment,
  removeParticipantFromAppointment,
  syncAppointmentParticipantsController,
} from "../controllers/appointments.controller";
import { authenticateToken, requireRole, type AuthenticatedRequest } from "../middleware/auth.middleware";
import { sseManager } from "../lib/sse";
import type { Response } from "express";

const router = Router();
const STAFF_ROLES = ["DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"] as const;

// Canal SSE en tiempo real para eventos de citas UGD
router.get("/stream", authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const clientId = `${req.user?.id || "admin"}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  sseManager.addClient(clientId, res, req.user?.id, req.user?.role?.code);
});

// Citas Presenciales de usuario
router.post("/agendar", authenticateToken, createAppointment);
router.post("/reservar", authenticateToken, createAppointment); // alias
router.get("/mis-citas", authenticateToken, getUserAppointments);
router.get("/mis-reservas", authenticateToken, getUserAppointments); // alias
router.delete("/citas/:id", authenticateToken, cancelAppointment);
router.delete("/reservas/:id", authenticateToken, cancelAppointment); // alias

// Endpoints Administrativos para Citas Presenciales
router.get("/admin", authenticateToken, requireRole(...STAFF_ROLES), getAllAppointmentsAdmin);
router.get("/admin/reservas", authenticateToken, requireRole(...STAFF_ROLES), getAllAppointmentsAdmin);

router.delete("/admin/:id", authenticateToken, requireRole(...STAFF_ROLES), adminCancelAppointment);
router.delete("/admin/reservas/:id", authenticateToken, requireRole(...STAFF_ROLES), adminCancelAppointment);

router.patch("/admin/:id/reschedule", authenticateToken, requireRole(...STAFF_ROLES), adminRescheduleAppointment);
router.patch("/admin/reservas/:id/reschedule", authenticateToken, requireRole(...STAFF_ROLES), adminRescheduleAppointment);

router.patch("/admin/:id/detalles", authenticateToken, requireRole(...STAFF_ROLES), updateAppointmentDetails);
router.patch("/admin/reservas/:id/detalles", authenticateToken, requireRole(...STAFF_ROLES), updateAppointmentDetails);

// Gestión de acompañantes (reuniones grupales)
router.put("/admin/:id/participants", authenticateToken, requireRole(...STAFF_ROLES), syncAppointmentParticipantsController);
router.put("/admin/reservas/:id/participants", authenticateToken, requireRole(...STAFF_ROLES), syncAppointmentParticipantsController);
router.post("/admin/:id/participants", authenticateToken, requireRole(...STAFF_ROLES), addParticipantToAppointment);
router.post("/admin/reservas/:id/participants", authenticateToken, requireRole(...STAFF_ROLES), addParticipantToAppointment);
router.delete("/admin/:id/participants/:userId", authenticateToken, requireRole(...STAFF_ROLES), removeParticipantFromAppointment);
router.delete("/admin/reservas/:id/participants/:userId", authenticateToken, requireRole(...STAFF_ROLES), removeParticipantFromAppointment);

export default router;
