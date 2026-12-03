/**
 * Isla sin interfaz: mantiene abierto el canal en tiempo real mientras haya sesión.
 * Se monta una sola vez en Layout.astro y persiste entre navegaciones (transition:persist).
 */
import { useRealtimeStream } from '../hooks/useRealtimeStream';
import { useAuthStore } from '../store/useAuthStore';

export const RealtimeSessionGuard = () => {
    const token = useAuthStore((s) => s.token);
    useRealtimeStream(Boolean(token));
    return null;
};
