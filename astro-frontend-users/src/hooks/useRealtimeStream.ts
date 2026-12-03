/**
 * Conexión al canal en tiempo real del backend (SSE).
 * Pide un ticket de un solo uso (el JWT nunca viaja en la URL), abre el stream y:
 *  - cierra la sesión ante lockdown o cuenta inhabilitada;
 *  - reenvía los demás eventos a las vistas (ver lib/tiempo-real.ts);
 *  - si el stream se cae, reconecta con espera creciente (1 s, 2 s, 4 s… hasta 30 s).
 */
import { useEffect } from 'react';
import api from '../lib/api';
import { getStoredToken } from '../store/useAuthStore';
import { cerrarSesionForzada } from '../lib/sesion';
import { EVENTOS_REENVIADOS, emitirEvento } from '../lib/tiempo-real';

const ESPERA_INICIAL_MS = 1000;
const ESPERA_MAXIMA_MS = 30000;

async function pedirTicket(): Promise<string | null> {
    try {
        const { data } = await api.post('/api/auth/sse-ticket');
        return data?.ticket || null;
    } catch {
        // 401 y PLATFORM_LOCKDOWN ya cerraron la sesión en el interceptor de api.ts
        return null;
    }
}

export function useRealtimeStream(activo: boolean): void {
    useEffect(() => {
        if (!activo || typeof window === 'undefined' || !('EventSource' in window)) return;

        let stream: EventSource | null = null;
        let reintento: ReturnType<typeof setTimeout> | null = null;
        let espera = ESPERA_INICIAL_MS;
        let detenido = false;

        const programarReconexion = () => {
            if (detenido || !getStoredToken()) return;
            reintento = setTimeout(conectar, espera);
            espera = Math.min(espera * 2, ESPERA_MAXIMA_MS);
        };

        const conectar = async () => {
            if (detenido || !getStoredToken()) return;
            const ticket = await pedirTicket();
            if (detenido) return;
            if (!ticket) return programarReconexion();

            stream = new EventSource(`${api.defaults.baseURL}/api/appointments/stream?ticket=${encodeURIComponent(ticket)}`);

            stream.addEventListener('connected', () => {
                espera = ESPERA_INICIAL_MS;
            });
            stream.addEventListener('system:lockdown', () => cerrarSesionForzada('lockdown'));
            stream.addEventListener('user:disabled', () => cerrarSesionForzada('inhabilitada'));
            EVENTOS_REENVIADOS.forEach((tipo) =>
                stream!.addEventListener(tipo, (e) => {
                    try {
                        emitirEvento(tipo, JSON.parse((e as MessageEvent).data));
                    } catch {
                        // Evento mal formado: se ignora
                    }
                }),
            );
            stream.onerror = () => {
                // El ticket es de un solo uso: para reconectar hay que pedir otro
                stream?.close();
                stream = null;
                programarReconexion();
            };
        };

        conectar();
        return () => {
            detenido = true;
            if (reintento) clearTimeout(reintento);
            stream?.close();
        };
    }, [activo]);
}
