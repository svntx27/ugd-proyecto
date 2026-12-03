/** Cierre de sesión forzado desde el navegador (lockdown, cuenta inhabilitada o token inválido). */
import { useAuthStore } from '../store/useAuthStore';

export type MotivoCierre = 'lockdown' | 'inhabilitada' | 'invalida';

const RUTAS_PUBLICAS = ['/login', '/activar', '/activar/contrasena', '/register'];

export function cerrarSesionForzada(motivo: MotivoCierre): void {
    useAuthStore.getState().logout();
    if (typeof window === 'undefined' || RUTAS_PUBLICAS.includes(window.location.pathname)) return;
    window.location.replace(motivo === 'lockdown' ? '/login?maintenance=true' : '/login');
}

/** Respuesta del backend que obliga a cerrar la sesión: 401, o 503 por mantenimiento crítico. */
export function motivoDeRespuesta(status: number, data: any): MotivoCierre | null {
    if (status === 401) return 'invalida';
    const lockdown = data?.code === 'PLATFORM_LOCKDOWN' || String(data?.error || '').includes('PLATFORM_LOCKDOWN');
    return status === 503 && lockdown ? 'lockdown' : null;
}
