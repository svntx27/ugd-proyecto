/** Ejecuta una acción cada vez que llega uno de los eventos indicados del canal en tiempo real. */
import { useEffect, useRef } from 'react';
import { escucharEvento, type EventosTiempoReal, type TipoEventoTiempoReal } from '../lib/tiempo-real';

export function useEventoTiempoReal<T extends TipoEventoTiempoReal>(tipos: T | T[], alRecibir: (detalle: EventosTiempoReal[T], tipo: T) => void): void {
    // La última versión de la acción, sin volver a suscribirse en cada render
    const accion = useRef(alRecibir);
    accion.current = alRecibir;
    const lista = Array.isArray(tipos) ? tipos : [tipos];
    const clave = lista.join('|');

    useEffect(() => {
        const bajas = lista.map((tipo) => escucharEvento(tipo, (detalle) => accion.current(detalle, tipo)));
        return () => bajas.forEach((baja) => baja());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clave]);
}
