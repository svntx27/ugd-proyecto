/**
 * Eventos en tiempo real del portal.
 * El canal SSE del backend (/api/appointments/stream) los recibe una sola vez y los reparte
 * dentro de la página como eventos del navegador, para que cada vista reaccione por su cuenta.
 */

export type SettingsEnVivo = Record<string, string>;

export interface RepresentanteEnVivo {
    id: number;
    nombre?: string;
    title?: string;
    ubicacion?: string;
    estado?: string;
    status?: string;
    userIsActive?: boolean;
}

/** Al doctorando solo le llega el id de sus citas afectadas, nunca datos de otros estudiantes. */
export interface AvisoCita {
    ids: number[];
}

export interface EventosTiempoReal {
    'system:settings-updated': SettingsEnVivo;
    'representative:updated': { action: string; representative: RepresentanteEnVivo };
    'appointment:created': AvisoCita;
    'appointment:cancelled': AvisoCita;
    'appointment:rescheduled': AvisoCita;
    'appointment:updated': AvisoCita;
}

export type TipoEventoTiempoReal = keyof EventosTiempoReal;

/** Eventos que se reenvían a las vistas. Lockdown y cuenta inhabilitada los atiende el guardián de sesión. */
export const EVENTOS_REENVIADOS: TipoEventoTiempoReal[] = [
    'system:settings-updated',
    'representative:updated',
    'appointment:created',
    'appointment:cancelled',
    'appointment:rescheduled',
    'appointment:updated',
];

export const EVENTOS_CITA: TipoEventoTiempoReal[] = ['appointment:created', 'appointment:cancelled', 'appointment:rescheduled', 'appointment:updated'];

const nombreEvento = (tipo: TipoEventoTiempoReal) => `ugd:${tipo}`;

export function emitirEvento<T extends TipoEventoTiempoReal>(tipo: T, detalle: EventosTiempoReal[T]): void {
    window.dispatchEvent(new CustomEvent(nombreEvento(tipo), { detail: detalle }));
}

/** Escucha un evento del canal; devuelve la función para dejar de escucharlo. */
export function escucharEvento<T extends TipoEventoTiempoReal>(tipo: T, alRecibir: (detalle: EventosTiempoReal[T]) => void): () => void {
    const manejador = (e: Event) => alRecibir((e as CustomEvent<EventosTiempoReal[T]>).detail);
    window.addEventListener(nombreEvento(tipo), manejador);
    return () => window.removeEventListener(nombreEvento(tipo), manejador);
}

/** Un asesor deja de aceptar citas si está pausado o su cuenta fue inhabilitada. */
export const representanteNoDisponible = (r: Partial<RepresentanteEnVivo> | null | undefined) =>
    Boolean(r) && (r!.estado === 'pausado' || r!.status === 'pausado' || r!.userIsActive === false);
