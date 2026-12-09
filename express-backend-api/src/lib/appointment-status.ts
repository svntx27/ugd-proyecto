export type ComputedAppointmentStatus = "active" | "completed";

function getEcuadorNow() {
  const nowStr = new Date().toLocaleString("en-US", { timeZone: "America/Guayaquil" });
  const now = new Date(nowStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentTotalMin = now.getHours() * 60 + now.getMinutes();
  return { now, today, currentTotalMin };
}

/**
 * Determina si la fecha y hora de inicio de una cita ya pasaron
 * según la hora oficial de Ecuador (America/Guayaquil).
 */
export function isAppointmentPast(
  date: string,
  startTime?: string | null,
  startHour?: number | null
): boolean {
  const { today, currentTotalMin } = getEcuadorNow();
  const startTimeStr = String(startTime || `${startHour ?? 8}:00`);

  try {
    const parts = String(date).split("-");
    const yearPart = Number(parts[0] || "2026");
    const monthPart = Number(parts[1] || "1");
    const dayPart = Number(parts[2] || "1");
    const resDate = new Date(yearPart, monthPart - 1, dayPart);

    if (resDate.getTime() > today.getTime()) {
      return false;
    }

    if (resDate.getTime() === today.getTime()) {
      const slotParts = startTimeStr.split(":");
      const slotHour = parseInt(slotParts[0] || "8", 10);
      const slotMin = parseInt(slotParts[1] || "0", 10);
      const slotTotalMin = slotHour * 60 + slotMin;
      return slotTotalMin < currentTotalMin;
    }

    return true;
  } catch (e) {
    console.error("Error parsing appointment date:", e);
    return true;
  }
}

/**
 * Calcula el estado dinámico de una cita:
 * - "active": turno vigente / confirmado (fecha y hora aún no pasan)
 * - "completed": turno finalizado (fecha y hora ya pasaron)
 */
export function computeAppointmentStatus(
  date: string,
  startTime?: string | null,
  startHour?: number | null
): ComputedAppointmentStatus {
  return isAppointmentPast(date, startTime, startHour) ? "completed" : "active";
}
