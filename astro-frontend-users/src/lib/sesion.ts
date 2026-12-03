/** Cierre de sesión forzado desde el navegador (lockdown, cuenta inhabilitada o token inválido). */
import { useAuthStore } from '../store/useAuthStore';

export type MotivoCierre = 'lockdown' | 'inhabilitada' | 'invalida';

const RUTAS_PUBLICAS = ['/login', '/activar', '/activar/contrasena', '/register'];

let cierreEnCurso = false;

/** Indica que ya hay una redirección forzada en marcha (otras redirecciones no deben pisarla). */
export function cierreForzadoEnCurso(): boolean {
    return cierreEnCurso;
}

export function cerrarSesionForzada(motivo: MotivoCierre): void {
    const redirigir = typeof window !== 'undefined' && !RUTAS_PUBLICAS.includes(window.location.pathname);
    // Se marca antes de borrar la sesión: al quedar sin token, useAuthGuard intentaría ir a /login sin el aviso
    if (redirigir) cierreEnCurso = true;
    useAuthStore.getState().logout();
    if (redirigir) window.location.replace(motivo === 'lockdown' ? '/login?maintenance=true' : '/login');
}

/** Respuesta del backend que obliga a cerrar la sesión: 401, o 503 por mantenimiento crítico. */
export function motivoDeRespuesta(status: number, data: any): MotivoCierre | null {
    if (status === 401) return 'invalida';
    const lockdown = data?.code === 'PLATFORM_LOCKDOWN' || String(data?.error || '').includes('PLATFORM_LOCKDOWN');
    return status === 503 && lockdown ? 'lockdown' : null;
}
