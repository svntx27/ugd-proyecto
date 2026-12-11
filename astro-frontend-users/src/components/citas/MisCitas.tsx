/**
 * Isla interactiva de "Mis citas": lista las citas, permite cancelarlas y se actualiza sola.
 * Recibe las citas ya cargadas en el servidor para que la primera vista no espere a la API.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import api from '../../lib/api';
import { toast } from '../../lib/toast';
import {
    cargoRepresentante,
    esAcompanante,
    esCitaGrupal,
    formatearFechaCita,
    normalizarCitas,
    puedeCancelarCita,
    tieneAcuerdos,
    type CitaConRepresentante,
} from '../../lib/citas';
import { BotonCancelar, EnlaceDetalle, EstadoCitaTexto, IndicadorAcuerdos, IndicadorGrupal } from './CitaPartes';
import { useEventoTiempoReal } from '../../hooks/useEventoTiempoReal';
import { EVENTOS_CITA } from '../../lib/tiempo-real';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface MisCitasProps {
    initialCitas: CitaConRepresentante[];
    duracionTurno?: string | number;
}

const ACTUALIZAR_CADA_MS = 15000;

export const MisCitas: React.FC<MisCitasProps> = ({ initialCitas, duracionTurno = 30 }) => {
    const [citas, setCitas] = useState<CitaConRepresentante[]>(initialCitas);
    const [citaACancelar, setCitaACancelar] = useState<number | null>(null);
    const [cancelando, setCancelando] = useState(false);

    const recargar = useCallback(async () => {
        try {
            const res = await api.get('/appointments/mis-citas');
            if (Array.isArray(res.data)) setCitas(normalizarCitas(res.data));
        } catch {
            // Si falla una actualización periódica se conserva la última lista conocida
        }
    }, []);

    useEffect(() => {
        // La lista del servidor puede tener unos segundos: se refresca apenas carga la página
        recargar();
        const intervalo = setInterval(recargar, ACTUALIZAR_CADA_MS);
        return () => clearInterval(intervalo);
    }, [recargar]);

    // Cambios de la UGD sobre sus citas (agendada, reagendada, cancelada o con acuerdos): al instante
    useEventoTiempoReal(EVENTOS_CITA, () => recargar());

    const confirmarCancelacion = async () => {
        if (citaACancelar === null) return;
        setCancelando(true);
        try {
            await api.delete(`/appointments/citas/${citaACancelar}`);
            toast.success('Cita cancelada', { description: 'El turno quedó libre para otros estudiantes.' });
            await recargar();
        } catch {
            toast.error('No se pudo cancelar la cita', { description: 'Inténtalo de nuevo en unos minutos.' });
        } finally {
            setCancelando(false);
            setCitaACancelar(null);
        }
    };

    if (citas.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                <Calendar className="mx-auto h-10 w-10 text-muted-foreground" />
                <p className="mt-3 text-sm text-muted">No tienes citas presenciales agendadas.</p>
                <a href="/agendar" className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4">
                    Agendar una cita
                </a>
            </div>
        );
    }

    return (
        <>
            {/* Móvil y tablet: una tarjeta por cita */}
            <ul className="space-y-3 md:hidden">
                {citas.map((cita) => (
                    <li key={cita.id} className="rounded-xl border border-border bg-surface p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="font-serif text-base leading-snug text-text-main">{cita.representative_nombre}</p>
                                {cargoRepresentante(cita) && <p className="mt-0.5 text-xs text-muted">{cargoRepresentante(cita)}</p>}
                            </div>
                            <EstadoCitaTexto estado={cita.estado} />
                        </div>
                        <p className="mt-3 text-sm tabular-nums text-text-main">
                            {formatearFechaCita(cita.fecha)} · <span className="font-medium">{cita.hora_inicio}</span>
                            <span className="text-muted"> · {duracionTurno} min</span>
                        </p>
                        <p className="mt-1 break-words text-sm text-text-body">{cita.materia}</p>
                        {esAcompanante(cita) && cita.usuario_nombre && (
                            <p className="mt-1 text-xs text-muted">
                                Solicitada por: <span className="font-medium text-text-body">{cita.usuario_nombre}</span>
                            </p>
                        )}
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <EnlaceDetalle cita={cita} />
                                {esCitaGrupal(cita) && <IndicadorGrupal cita={cita} />}
                                {tieneAcuerdos(cita) && <IndicadorAcuerdos />}
                            </div>
                            {puedeCancelarCita(cita) && <BotonCancelar cita={cita} onCancelar={setCitaACancelar} />}
                        </div>
                    </li>
                ))}
            </ul>

            {/* Escritorio: tabla */}
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface md:block">
                <table className="w-full text-left text-sm">
                    <caption className="sr-only">Citas presenciales agendadas</caption>
                    <thead>
                        <tr className="text-[11px] uppercase tracking-wide text-muted">
                            <th scope="col" className="px-6 py-3 font-medium">Representante</th>
                            <th scope="col" className="px-4 py-3 font-medium">Fecha</th>
                            <th scope="col" className="px-4 py-3 font-medium">Hora</th>
                            <th scope="col" className="px-4 py-3 font-medium">Motivo</th>
                            <th scope="col" className="px-4 py-3 font-medium">Duración</th>
                            <th scope="col" className="px-4 py-3 font-medium">Estado</th>
                            <th scope="col" className="px-6 py-3 font-medium text-right">
                                <span className="sr-only">Acciones</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle border-t border-border-subtle tabular-nums">
                        {citas.map((cita) => (
                            <tr key={cita.id}>
                                <td className="px-6 py-4">
                                    <div className="font-serif text-base text-text-main">{cita.representative_nombre}</div>
                                    {cargoRepresentante(cita) && <div className="mt-0.5 text-xs text-muted">{cargoRepresentante(cita)}</div>}
                                </td>
                                <td className="whitespace-nowrap px-4 py-4 text-text-body">{formatearFechaCita(cita.fecha)}</td>
                                <td className="px-4 py-4 font-medium text-text-main">{cita.hora_inicio}</td>
                                <td className="px-4 py-4 text-text-body">
                                    {cita.materia}
                                    {esAcompanante(cita) && cita.usuario_nombre && (
                                        <p className="mt-1 text-xs text-muted">
                                            Solicitada por: <span className="font-medium text-text-body">{cita.usuario_nombre}</span>
                                        </p>
                                    )}
                                    {(esCitaGrupal(cita) || tieneAcuerdos(cita)) && (
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                            {esCitaGrupal(cita) && <IndicadorGrupal cita={cita} />}
                                            {tieneAcuerdos(cita) && <IndicadorAcuerdos />}
                                        </div>
                                    )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-4 text-muted">{duracionTurno} min</td>
                                <td className="px-4 py-4">
                                    <EstadoCitaTexto estado={cita.estado} />
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center justify-end gap-2">
                                        <EnlaceDetalle cita={cita} />
                                        {puedeCancelarCita(cita) && <BotonCancelar cita={cita} onCancelar={setCitaACancelar} />}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={citaACancelar !== null}
                onClose={() => setCitaACancelar(null)}
                title="Cancelar cita presencial"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setCitaACancelar(null)}>
                            Mantener cita
                        </Button>
                        <Button onClick={confirmarCancelacion} disabled={cancelando}>
                            {cancelando ? 'Cancelando…' : 'Confirmar cancelación'}
                        </Button>
                    </>
                }
            >
                <p className="py-2 text-text-body">El turno quedará libre de inmediato para otros estudiantes.</p>
            </Modal>
        </>
    );
};
