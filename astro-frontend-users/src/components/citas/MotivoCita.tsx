/**
 * Selector de motivo de cita según el rol del representante UGD:
 * - Roles con agenda oficial estructurada (ANALISTA_TECNICO, ANALISTA_PROCESOS):
 *   desplegables en cascada (Categoría → Subcategoría → Opción).
 * - Roles de respaldo (DIRECTOR, GENERAL): desplegable plano + "Otro motivo".
 */
import React, { useEffect, useState } from 'react';
import {
    AGENDA_MOTIVOS_POR_ROL,
    MOTIVOS_POR_ROL,
    OTRO_MOTIVO,
    formatearMotivoCita,
    rolDeRepresentante,
} from '../../lib/motivos-cita';
import type { Representative } from '../../types';
import { Seleccion } from '../ui/Seleccion';

interface MotivoCitaProps {
    representante: Representative & { roleCode?: string | null };
    onChange: (motivo: string) => void;
}

export const MotivoCita: React.FC<MotivoCitaProps> = ({ representante, onChange }) => {
    const rol = rolDeRepresentante(representante);
    const categorias = AGENDA_MOTIVOS_POR_ROL[rol];

    // Estado para agenda en cascada
    const [categoriaId, setCategoriaId] = useState('');
    const [subcategoriaId, setSubcategoriaId] = useState('');
    const [opcionFinal, setOpcionFinal] = useState('');

    // Estado para agenda plana (DIRECTOR / GENERAL)
    const [seleccionPlana, setSeleccionPlana] = useState('');

    // Si cambia el representante en la misma vista, reiniciar selección
    useEffect(() => {
        setCategoriaId('');
        setSubcategoriaId('');
        setOpcionFinal('');
        setSeleccionPlana('');
        onChange('');
    }, [representante.id, rol]);

    // --- Modo jerárquico en cascada (ANALISTA_TECNICO / ANALISTA_PROCESOS) ---
    if (categorias) {
        const categoriaActiva = categorias.find((c) => c.id === categoriaId);
        const subcategoriaActiva = categoriaActiva?.subcategorias.find((s) => s.id === subcategoriaId);

        const elegirCategoria = (id: string) => {
            setCategoriaId(id);
            setOpcionFinal('');

            const cat = categorias.find((c) => c.id === id);
            if (!cat) {
                setSubcategoriaId('');
                onChange('');
                return;
            }

            // Si la categoría solo tiene una subcategoría, seleccionarla automáticamente
            if (cat.subcategorias.length === 1) {
                const unica = cat.subcategorias[0];
                setSubcategoriaId(unica.id);
                onChange(formatearMotivoCita(cat, unica));
                return;
            }

            setSubcategoriaId('');
            onChange('');
        };

        const elegirSubcategoria = (id: string) => {
            setSubcategoriaId(id);
            setOpcionFinal('');

            const sub = categoriaActiva?.subcategorias.find((s) => s.id === id);
            onChange(formatearMotivoCita(categoriaActiva, sub));
        };

        const elegirOpcion = (valor: string) => {
            setOpcionFinal(valor);
            onChange(formatearMotivoCita(categoriaActiva, subcategoriaActiva, valor));
        };

        const mostrarSubcategorias = Boolean(categoriaActiva && categoriaActiva.subcategorias.length > 1);
        const mostrarOpciones = Boolean(subcategoriaActiva && subcategoriaActiva.opciones.length > 0);

        return (
            <div className="space-y-3">
                <Seleccion
                    id="motivo"
                    opciones={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
                    valor={categoriaId}
                    onChange={elegirCategoria}
                    placeholder="Selecciona el motivo de tu cita"
                />

                {mostrarSubcategorias && categoriaActiva && (
                    <div>
                        <label htmlFor="motivo-subcategoria" className="mb-1.5 block text-xs font-medium text-muted">
                            Tipo de trámite
                        </label>
                        <Seleccion
                            id="motivo-subcategoria"
                            opciones={categoriaActiva.subcategorias.map((s) => ({
                                valor: s.id,
                                etiqueta: s.nombre,
                            }))}
                            valor={subcategoriaId}
                            onChange={elegirSubcategoria}
                            placeholder="Selecciona el tipo de trámite"
                        />
                    </div>
                )}

                {mostrarOpciones && subcategoriaActiva && (
                    <div>
                        <label htmlFor="motivo-opcion" className="mb-1.5 block text-xs font-medium text-muted">
                            Detalle específico
                        </label>
                        <Seleccion
                            id="motivo-opcion"
                            opciones={subcategoriaActiva.opciones.map((op) => ({ valor: op, etiqueta: op }))}
                            valor={opcionFinal}
                            onChange={elegirOpcion}
                            placeholder="Selecciona una opción específica"
                        />
                    </div>
                )}
            </div>
        );
    }

    // --- Modo plano de respaldo (DIRECTOR / GENERAL) ---
    const opcionesPlanas = [
        ...MOTIVOS_POR_ROL[rol].map((m) => ({ valor: m, etiqueta: m })),
        { valor: OTRO_MOTIVO, etiqueta: OTRO_MOTIVO },
    ];

    const elegirPlano = (valor: string) => {
        setSeleccionPlana(valor);
        onChange(valor);
    };

    return (
        <div className="space-y-3">
            <Seleccion
                id="motivo"
                opciones={opcionesPlanas}
                valor={seleccionPlana}
                onChange={elegirPlano}
                placeholder="Selecciona el motivo de tu cita"
            />
        </div>
    );
};
