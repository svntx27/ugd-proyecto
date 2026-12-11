/** Tipos, estados y formato de las citas, compartidos por el servidor, "Mis citas" y el detalle de cada cita. */

/** Estados que calcula el backend en GET /api/appointments/mis-citas. */
export type EstadoCita = 'active' | 'completed';

/** Rol del doctorando autenticado dentro de una cita presencial. */
export type RolParticipacionCita = 'TITULAR' | 'ACOMPANANTE';

export interface ParticipanteCita {
    user_id?: string | null;
    doctorando_id?: string | null;
    nombre: string;
    email?: string | null;
    cedula?: string | null;
    is_pre_registered?: boolean;
    added_by?: string | null;
    added_at?: string | null;
}

export interface CitaConRepresentante {
    id: number;
    user_id?: string | null;
    usuario_nombre?: string | null;
    usuario_email?: string | null;
    fecha: string;
    hora_inicio: string;
    materia: string;
    estado?: EstadoCita | string;
    is_group_appointment?: boolean;
    participation_role?: RolParticipacionCita;
    participants?: ParticipanteCita[];
    representative_id?: number;
    representative_nombre: string;
    /** Cargo del funcionario asignado (por ejemplo "Director UGD" si la cita se delegó a Dirección). */
    representative_cargo?: string | null;
    representative_title?: string | null;
    /** Conclusiones y acuerdos registrados en la cita presencial. */
    notes?: string | null;
    /** Quién registró los acuerdos y cuándo. */
    attended_by?: string | null;
    attended_at?: string | null;
    /** Última edición de los acuerdos, si la hubo. */
    notes_updated_by?: string | null;
    notes_updated_at?: string | null;
    created_at?: string | null;
    [key: string]: any;
}

/** Etiqueta y color del punto de cada estado (tokens de global.css). */
export const ESTADOS_CITA: Record<EstadoCita, { label: string; punto: string }> = {
    active: { label: 'Confirmada', punto: 'bg-status-success' },
    completed: { label: 'Finalizada', punto: 'bg-muted-foreground' },
};

export const estadoCita = (estado?: string) => ESTADOS_CITA[estado as EstadoCita] ?? ESTADOS_CITA.completed;

export const cargoRepresentante = (cita: CitaConRepresentante) => cita.representative_cargo || cita.representative_title || null;

export const tieneAcuerdos = (cita: CitaConRepresentante) => Boolean(cita.notes?.trim());

export const esAcompanante = (cita: CitaConRepresentante) => cita.participation_role === 'ACOMPANANTE';

export const esCitaGrupal = (cita: CitaConRepresentante) =>
    Boolean(cita.is_group_appointment || (cita.participants && cita.participants.length > 0));

/** Solo el titular puede cancelar un turno activo; los acompañantes tienen vista de solo lectura. */
export const puedeCancelarCita = (cita: CitaConRepresentante) => cita.estado === 'active' && !esAcompanante(cita);

/** "27/11/2026" */
export const formatearFechaCita = (fecha: string) => {
    const [anio, mes, dia] = String(fecha).split('T')[0].split('-');
    return dia && mes && anio ? `${dia}/${mes}/${anio}` : String(fecha);
};

/** Hora de fin del turno: "09:00" + 30 min = "09:30". */
export const horaFin = (inicio: string, minutos: number) => {
    const [h, m] = String(inicio).split(':').map(Number);
    if (Number.isNaN(h)) return null;
    const total = h * 60 + (m || 0) + minutos;
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/** "26 de noviembre de 2026, 16:40" en hora de Ecuador. */
export const formatFechaHoraEcuador = (valor?: string | null) => {
    if (!valor) return null;
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return null;
    return fecha.toLocaleString('es-EC', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'America/Guayaquil',
    });
};

/** Normaliza y ordena las citas: las más recientes primero. */
export const normalizarCitas = (lista: any[]): CitaConRepresentante[] =>
    lista
        .map((a) => {
            const participants: ParticipanteCita[] = Array.isArray(a.participants) ? a.participants : [];
            return {
                ...a,
                representative_nombre: a.representative_nombre || a.lab_nombre || 'Representante UGD',
                representative_id: a.representative_id || a.lab_id,
                participants,
                is_group_appointment: Boolean(a.is_group_appointment || participants.length > 0),
            };
        })
        .sort((a, b) => {
            const fa = String(a.fecha || '').split('T')[0];
            const fb = String(b.fecha || '').split('T')[0];
            if (fa !== fb) return fa > fb ? -1 : 1;
            return String(b.hora_inicio || '').localeCompare(String(a.hora_inicio || ''));
        });
