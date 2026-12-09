import type { Response } from "express";

/** Roles del personal UGD que reciben el detalle completo de las citas en tiempo real. */
export const STAFF_ROLES = ["DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"] as const;

interface SSEClient {
  id: string;
  res: Response;
  userId?: string;
  roleCode?: string;
}

class SSEManager {
  private clients: Map<string, SSEClient> = new Map();

  getActiveClientCount(): number {
    return this.clients.size;
  }

  addClient(id: string, res: Response, userId?: string, roleCode?: string): void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    const flushable = res as Response & { flushHeaders?: () => void };
    if (typeof flushable.flushHeaders === "function") {
      flushable.flushHeaders();
    }

    const pingInterval = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(pingInterval);
        this.clients.delete(id);
      }
    }, 25000);

    const client: SSEClient = { id, res, userId, roleCode };
    this.clients.set(id, client);

    // Mensaje de confirmación de conexión
    res.write(
      `event: connected\ndata: ${JSON.stringify({
        status: "connected",
        timestamp: new Date().toISOString(),
      })}\n\n`
    );

    res.on("close", () => {
      clearInterval(pingInterval);
      this.clients.delete(id);
    });
  }

  broadcast(event: string, payload: unknown): void {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.write(data);
      } catch {
        this.clients.delete(id);
      }
    }
  }

  /** Envía el evento solo a las conexiones cuyo rol está en la lista (por ejemplo, el personal UGD). */
  broadcastToRoles(roles: readonly string[], event: string, payload: unknown): void {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      if (!client.roleCode || !roles.includes(client.roleCode)) continue;
      try {
        client.res.write(data);
      } catch {
        this.clients.delete(id);
      }
    }
  }

  /**
   * Eventos de citas: el detalle completo llega solo al personal UGD; al doctorando dueño de la cita
   * se le envía únicamente el id, para que refresque su lista sin recibir datos de otros estudiantes.
   */
  emitAppointmentEvent(event: string, staffPayload: unknown, ownerUserId: string | null | undefined, appointmentIds: number[]): void {
    this.broadcastToRoles(STAFF_ROLES, event, staffPayload);
    if (ownerUserId) {
      this.sendToUser(ownerUserId, event, { ids: appointmentIds });
    }
  }

  broadcastExceptRole(excludedRole: string, event: string, payload: unknown, closeAfterMs?: number): void {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      if (client.roleCode === excludedRole) continue;
      try {
        client.res.write(data);
        if (closeAfterMs !== undefined) {
          setTimeout(() => {
            try {
              client.res.end();
            } catch {
              // Ignorar si ya cerró
            }
            this.clients.delete(id);
          }, closeAfterMs);
        }
      } catch {
        this.clients.delete(id);
      }
    }
  }

  sendToUser(userId: string, event: string, payload: unknown, closeAfterMs?: number): void {
    if (!userId) return;
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      if (client.userId !== userId) continue;
      try {
        client.res.write(data);
        if (closeAfterMs !== undefined) {
          setTimeout(() => {
            try {
              client.res.end();
            } catch {
              // Ignorar si ya cerró
            }
            this.clients.delete(id);
          }, closeAfterMs);
        }
      } catch {
        this.clients.delete(id);
      }
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

export const sseManager = new SSEManager();
