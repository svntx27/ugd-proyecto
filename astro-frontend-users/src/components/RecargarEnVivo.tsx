/**
 * Isla sin interfaz para páginas renderizadas en el servidor: cuando llega uno de los eventos
 * indicados, vuelve a pedir la página para mostrar los datos actualizados (sin recargar todo el sitio).
 */
import { navigate } from 'astro:transitions/client';
import { useRef } from 'react';
import { useEventoTiempoReal } from '../hooks/useEventoTiempoReal';
import type { AvisoCita, TipoEventoTiempoReal } from '../lib/tiempo-real';

interface RecargarEnVivoProps {
    eventos: TipoEventoTiempoReal[];
    /** Si se indica, los eventos de citas solo recargan cuando afectan a esta cita. */
    idCita?: number;
}

const AGRUPAR_MS = 300;

export const RecargarEnVivo = ({ eventos, idCita }: RecargarEnVivoProps) => {
    const pendiente = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEventoTiempoReal(eventos, (detalle, tipo) => {
        const ids = tipo.startsWith('appointment:') ? (detalle as AvisoCita)?.ids : undefined;
        if (idCita !== undefined && ids && !ids.includes(idCita)) return;
        // Varios cambios seguidos (por ejemplo, guardar todos los ajustes) se resuelven con una sola recarga
        if (pendiente.current) clearTimeout(pendiente.current);
        pendiente.current = setTimeout(() => navigate(window.location.href, { history: 'replace' }), AGRUPAR_MS);
    });

    return null;
};
