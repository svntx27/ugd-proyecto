/**
 * Banner institucional de la UGD (comunicado clasificado con vigencia programada).
 * - Login: se renderiza solo en el servidor, versión compacta y sin botón de cerrar.
 * - Portal: isla que se actualiza en vivo con "system:settings-updated", revisa la vigencia cada
 *   minuto y permite ocultar los avisos no urgentes durante la sesión del navegador.
 * Si no corresponde mostrarlo no deja ningún contenedor ni espacio vacío.
 */
import { useEffect, useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { bannerVisible, extraerAjustesBanner, type AjustesBanner, type LugarBanner, type TipoBanner } from '../lib/banner';
import { useEventoTiempoReal } from '../hooks/useEventoTiempoReal';

interface BannerInstitucionalProps {
    ajustes: AjustesBanner;
    lugar: LugarBanner;
    /** Escucha el canal en tiempo real (solo cuando el banner es su propia isla en el portal). */
    enVivo?: boolean;
    className?: string;
}

const ESTILOS: Record<TipoBanner, { etiqueta: string; Icono: typeof Info; caja: string; acento: string; textoEtiqueta?: string }> = {
    info: {
        etiqueta: 'Comunicado oficial UGD',
        Icono: Info,
        caja: 'border-status-info-border bg-status-info-bg',
        acento: 'text-status-info',
    },
    warning: {
        etiqueta: 'Aviso operativo',
        Icono: AlertTriangle,
        caja: 'border-status-warning-border bg-status-warning-bg',
        acento: 'text-status-warning',
    },
    urgent: {
        etiqueta: 'Aviso urgente',
        Icono: AlertOctagon,
        caja: 'border-status-danger-border bg-status-danger-bg',
        acento: 'text-status-danger',
        textoEtiqueta: 'text-[#8A2D2D]',
    },
    success: {
        etiqueta: 'Novedad UGD',
        Icono: CheckCircle2,
        caja: 'border-status-success-border bg-status-success-bg',
        acento: 'text-status-success',
    },
};

const CLAVE_CERRADO = 'ugd:banner-cerrado';
const REVISAR_VIGENCIA_MS = 60 * 1000;

export const BannerInstitucional = ({ ajustes: ajustesIniciales, lugar, enVivo = false, className = '' }: BannerInstitucionalProps) => {
    const [ajustes, setAjustes] = useState(ajustesIniciales);
    const [ahora, setAhora] = useState(() => new Date());
    const [firmaCerrada, setFirmaCerrada] = useState<string | null>(null);
    const esPortal = lugar === 'portal';

    // Nuevos datos del servidor (por ejemplo, al navegar a otra página del portal)
    useEffect(() => setAjustes(ajustesIniciales), [JSON.stringify(ajustesIniciales)]);

    useEventoTiempoReal('system:settings-updated', (nuevos) => {
        if (enVivo) setAjustes(extraerAjustesBanner(nuevos));
    });

    useEffect(() => {
        if (!esPortal) return;
        try {
            setFirmaCerrada(sessionStorage.getItem(CLAVE_CERRADO));
        } catch {
            // Almacenamiento no disponible: el aviso simplemente no se puede ocultar
        }
        const reloj = setInterval(() => setAhora(new Date()), REVISAR_VIGENCIA_MS);
        return () => clearInterval(reloj);
    }, [esPortal]);

    const banner = bannerVisible(ajustes, lugar, ahora);
    if (!banner) return null;

    const descartable = esPortal && banner.tipo !== 'urgent';
    if (descartable && firmaCerrada === banner.firma) return null;

    const { etiqueta, Icono, caja, acento, textoEtiqueta = acento } = ESTILOS[banner.tipo];

    const cerrar = () => {
        setFirmaCerrada(banner.firma);
        try {
            sessionStorage.setItem(CLAVE_CERRADO, banner.firma);
        } catch {
            // Sin almacenamiento solo se oculta en esta página
        }
    };

    return (
        <section
            role={banner.tipo === 'urgent' ? 'alert' : 'status'}
            aria-label={etiqueta}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 sm:px-5 sm:py-3.5 ${caja} ${className}`}
        >
            <Icono className={`mt-0.5 h-4 w-4 shrink-0 ${acento}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
                <p className={`text-[10px] font-bold uppercase tracking-wider ${textoEtiqueta}`}>{etiqueta}</p>
                <p className={`mt-0.5 font-bold text-text-main ${esPortal ? 'text-sm' : 'text-[13px]'}`}>{banner.titulo}</p>
                <p className={`mt-0.5 whitespace-pre-line break-words leading-relaxed text-text-body ${esPortal ? 'text-[13px]' : 'text-xs'}`}>
                    {banner.mensaje}
                </p>
            </div>
            {descartable && (
                <button
                    type="button"
                    onClick={cerrar}
                    aria-label="Ocultar aviso"
                    className={`-mr-1 -mt-0.5 shrink-0 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 focus:outline-none ${acento}`}
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </section>
    );
};
