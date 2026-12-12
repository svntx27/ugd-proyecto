"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetBody,
    SheetTitle,
    SheetDescription,
    SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Representative, CreateBookingRequest } from "@/services/appointment.service";
import { CalendarPlus, Clock, UserCheck, FileText, Tag } from "lucide-react";
import { toast } from "sonner";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";
import {
    generateTimeSlots,
    buildSlotOptions,
    DEFAULT_START_HOUR,
    DEFAULT_SLOT_INTERVAL,
} from "@/lib/schedule.helper";
import {
    AGENDA_MOTIVOS_POR_ROL,
    MOTIVOS_POR_ROL,
    OTRO_MOTIVO,
    formatearMotivoCita,
    parseMotivoCita,
    rolDeRepresentante,
} from "@/lib/motivos-cita";
import { getRepresentativeRoleMeta } from "@/lib/role-badge.helper";

interface AppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedDate: Date;
    initialSlot?: string;
    representatives: Representative[];
    onSave: (data: CreateBookingRequest) => void;
    timeSlots?: string[];
    slotInterval?: number;
}

export function AppointmentModal({
    isOpen,
    onClose,
    selectedDate,
    initialSlot,
    representatives,
    onSave,
    timeSlots,
    slotInterval = DEFAULT_SLOT_INTERVAL,
}: AppointmentModalProps) {
    const availableSlots = useMemo(() => {
        return timeSlots && timeSlots.length > 0 ? timeSlots : generateTimeSlots();
    }, [timeSlots]);

    const defaultInitialSlot = initialSlot || availableSlots[0] || DEFAULT_START_HOUR;
    const [representativeId, setRepresentativeId] = useState<string>("");
    const [selectedSlot, setSelectedSlot] = useState(defaultInitialSlot);
    const [categoriaId, setCategoriaId] = useState("");
    const [subcategoriaId, setSubcategoriaId] = useState("");
    const [opcionFinal, setOpcionFinal] = useState("");
    const [seleccionPlana, setSeleccionPlana] = useState("");
    const [materia, setMateria] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setSelectedSlot(initialSlot || availableSlots[0] || DEFAULT_START_HOUR);
            setCategoriaId("");
            setSubcategoriaId("");
            setOpcionFinal("");
            setSeleccionPlana("");
            setMateria("");
            setIsSubmitting(false);
            setRepresentativeId((prev) =>
                prev || (representatives.length > 0 ? representatives[0].id.toString() : "")
            );
        }
    }, [isOpen, initialSlot, representatives, availableSlots]);

    const formattedSelectedDate = useMemo(() => {
        return new Intl.DateTimeFormat('es-ES', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(selectedDate);
    }, [selectedDate]);

    const selectedRepresentative = useMemo(() => {
        return representatives.find(r => r.id.toString() === representativeId);
    }, [representatives, representativeId]);

    const repRol = useMemo(() => {
        return rolDeRepresentante(selectedRepresentative);
    }, [selectedRepresentative]);

    const categoriasCatalogo = useMemo(() => {
        return AGENDA_MOTIVOS_POR_ROL[repRol];
    }, [repRol]);

    // Reiniciar selección de motivo al cambiar de representante o su rol
    useEffect(() => {
        setCategoriaId("");
        setSubcategoriaId("");
        setOpcionFinal("");
        setSeleccionPlana("");
        setMateria("");
    }, [representativeId, repRol]);

    const categoriaActiva = useMemo(() => {
        return categoriasCatalogo?.find((c) => c.id === categoriaId);
    }, [categoriasCatalogo, categoriaId]);

    const subcategoriaActiva = useMemo(() => {
        return categoriaActiva?.subcategorias.find((s) => s.id === subcategoriaId);
    }, [categoriaActiva, subcategoriaId]);

    const categoriaOptions: CustomSelectOption[] = useMemo(() => {
        if (!categoriasCatalogo) return [];
        return categoriasCatalogo.map((c) => ({
            value: c.id,
            label: c.nombre,
            sublabel: c.tipo === "oficial" ? "Trámite oficial UGD" : "Consulta general / sistema",
            dotClass: c.tipo === "oficial" ? "bg-primary" : "bg-muted-foreground",
        }));
    }, [categoriasCatalogo]);

    const subcategoriaOptions: CustomSelectOption[] = useMemo(() => {
        if (!categoriaActiva) return [];
        return categoriaActiva.subcategorias.map((s) => ({
            value: s.id,
            label: s.nombre,
        }));
    }, [categoriaActiva]);

    const opcionFinalOptions: CustomSelectOption[] = useMemo(() => {
        if (!subcategoriaActiva) return [];
        return subcategoriaActiva.opciones.map((op) => ({
            value: op,
            label: op,
        }));
    }, [subcategoriaActiva]);

    const opcionesPlanas: CustomSelectOption[] = useMemo(() => {
        return [
            ...MOTIVOS_POR_ROL[repRol].map((m) => ({ value: m, label: m })),
            { value: OTRO_MOTIVO, label: OTRO_MOTIVO },
        ];
    }, [repRol]);

    const handleCategoriaChange = (id: string) => {
        setCategoriaId(id);
        setOpcionFinal("");

        const cat = categoriasCatalogo?.find((c) => c.id === id);
        if (!cat) {
            setSubcategoriaId("");
            setMateria("");
            return;
        }

        if (cat.subcategorias.length === 1) {
            const unica = cat.subcategorias[0];
            setSubcategoriaId(unica.id);
            setMateria(formatearMotivoCita(cat, unica));
            return;
        }

        setSubcategoriaId("");
        setMateria("");
    };

    const handleSubcategoriaChange = (id: string) => {
        setSubcategoriaId(id);
        setOpcionFinal("");

        const sub = categoriaActiva?.subcategorias.find((s) => s.id === id);
        setMateria(formatearMotivoCita(categoriaActiva, sub));
    };

    const handleOpcionFinalChange = (valor: string) => {
        setOpcionFinal(valor);
        setMateria(formatearMotivoCita(categoriaActiva, subcategoriaActiva, valor));
    };

    const handlePlanoChange = (valor: string) => {
        setSeleccionPlana(valor);
        setMateria(valor);
    };

    const mostrarSubcategorias = Boolean(categoriaActiva && categoriaActiva.subcategorias.length > 1);
    const mostrarOpcionesFinales = Boolean(subcategoriaActiva && subcategoriaActiva.opciones.length > 0);
    const parsedMateriaPreview = useMemo(() => parseMotivoCita(materia), [materia]);

    const representativeOptions: CustomSelectOption[] = useMemo(() => {
        return representatives.map((rep) => {
            const roleMeta = getRepresentativeRoleMeta(rep);
            return {
                value: rep.id.toString(),
                label: rep.nombre,
                sublabel: `${rep.title || roleMeta.label} • ${rep.ubicacion || 'Oficina UGD'}`,
                dotClass: roleMeta.dotClass,
            };
        });
    }, [representatives]);

    const slotOptions: CustomSelectOption[] = useMemo(() => {
        return buildSlotOptions(availableSlots, slotInterval);
    }, [availableSlots, slotInterval]);

    const handleSave = async () => {
        if (!representativeId) {
            toast.error("Por favor, seleccione un representante UGD.");
            return;
        }

        if (!materia.trim()) {
            toast.error("Por favor, seleccione el motivo completo de la cita.");
            return;
        }

        setIsSubmitting(true);
        try {
            const yyyy = selectedDate.getFullYear();
            const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
            const dd = String(selectedDate.getDate()).padStart(2, '0');
            const localDateStr = `${yyyy}-${mm}-${dd}`;

            await onSave({
                representative_id: Number(representativeId),
                lab_id: Number(representativeId),
                fecha: localDateStr,
                horas: [selectedSlot],
                materia: materia.trim(),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()} preventClose={isSubmitting}>
            <SheetContent size="lg" className="p-0 overflow-hidden">
                {/* Cabecera de Alto Impacto */}
                <SheetHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 mb-0 border-b border-border-subtle pr-12">
                    <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gold-light border border-gold-border flex items-center justify-center text-gold shadow-2xs shrink-0">
                            <CalendarPlus className="w-6 h-6 text-gold" />
                        </div>
                        <div className="min-w-0">
                            <SheetTitle className="text-lg sm:text-xl font-serif font-bold text-foreground tracking-tight">
                                Agendar Cita Presencial UGD
                            </SheetTitle>
                            <SheetDescription className="text-xs text-foreground-muted mt-0.5">
                                Reserva un turno de atención personalizada en la Unidad de Gestión de Doctorados.
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                <SheetBody className="px-5 sm:px-6 py-4 flex flex-col gap-4">
                    {/* Tarjeta Ejecutiva de Fecha y Horario */}
                    <div className="bg-background p-3.5 rounded-2xl border border-border flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-card border border-border-strong flex flex-col items-center justify-center text-primary-deep shrink-0 font-mono shadow-2xs">
                                <span className="text-[9px] font-bold uppercase leading-none text-muted-foreground">
                                    {selectedDate.toLocaleDateString('es-ES', { month: 'short' })}
                                </span>
                                <span className="text-base font-bold leading-tight">
                                    {selectedDate.getDate()}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                                    Fecha del Turno
                                </span>
                                <p className="text-xs sm:text-sm font-bold text-foreground capitalize truncate">
                                    {formattedSelectedDate}
                                </p>
                            </div>
                        </div>

                        <div className="text-right shrink-0">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                                Turno Seleccionado
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-role-dev bg-accent px-2.5 py-1 rounded-full border border-border-strong shadow-2xs mt-0.5">
                                <Clock className="w-3 h-3 text-primary" />
                                {selectedSlot} HS (30 min)
                            </span>
                        </div>
                    </div>

                    {/* Grilla de Selección: Representante y Horario */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Selector Representante Personalizado */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground-soft flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-primary" />
                                <span>Representante UGD</span>
                            </label>
                            <CustomSelect
                                value={representativeId}
                                onChange={(val) => setRepresentativeId(val)}
                                options={representativeOptions}
                                placeholder="Seleccione un representante..."
                            />
                            {selectedRepresentative && (
                                <p className="text-[10px] text-muted-foreground truncate px-1">
                                    {selectedRepresentative.title || 'Personal UGD'} • {selectedRepresentative.ubicacion || 'Oficina UGD'}
                                </p>
                            )}
                        </div>

                        {/* Selector Horario Personalizado */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground-soft flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-primary" />
                                <span>Franja Horaria</span>
                            </label>
                            <CustomSelect
                                value={selectedSlot}
                                onChange={(val) => setSelectedSlot(val)}
                                options={slotOptions}
                                placeholder="Seleccione horario..."
                                align="right"
                            />
                            <p className="text-[10px] text-muted-foreground truncate px-1 font-mono">
                                Intervalo de atención: 30 minutos
                            </p>
                        </div>
                    </div>

                    {/* Selector Oficial de Motivo de la Cita / Trámite */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-foreground-soft flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-primary" />
                                <span>Motivo de la Cita / Trámite</span>
                            </label>
                            <span className="text-[10px] font-semibold text-muted-foreground bg-surface-subtle border border-border px-2 py-0.5 rounded-md">
                                {categoriasCatalogo ? "Catálogo oficial UGD" : "Listado de respaldo"}
                            </span>
                        </div>

                        {categoriasCatalogo ? (
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <span className="text-[11px] font-medium text-muted-foreground block">
                                        Categoría
                                    </span>
                                    <CustomSelect
                                        value={categoriaId}
                                        onChange={handleCategoriaChange}
                                        options={categoriaOptions}
                                        placeholder="Seleccione la categoría del trámite..."
                                    />
                                </div>

                                {mostrarSubcategorias && categoriaActiva && (
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-muted-foreground block">
                                            Tipo de trámite
                                        </span>
                                        <CustomSelect
                                            value={subcategoriaId}
                                            onChange={handleSubcategoriaChange}
                                            options={subcategoriaOptions}
                                            placeholder="Seleccione el tipo de trámite..."
                                        />
                                    </div>
                                )}

                                {mostrarOpcionesFinales && subcategoriaActiva && (
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-muted-foreground block">
                                            Detalle específico
                                        </span>
                                        <CustomSelect
                                            value={opcionFinal}
                                            onChange={handleOpcionFinalChange}
                                            options={opcionFinalOptions}
                                            placeholder="Seleccione el detalle específico..."
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <CustomSelect
                                value={seleccionPlana}
                                onChange={handlePlanoChange}
                                options={opcionesPlanas}
                                placeholder="Seleccione el motivo de la cita..."
                            />
                        )}

                        {materia && (
                            <div className="p-3 rounded-xl bg-surface-subtle border border-border space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                    <Tag className="w-3 h-3 text-primary" />
                                    Motivo seleccionado
                                </span>
                                {parsedMateriaPreview.hasCategoria && parsedMateriaPreview.categoria ? (
                                    <div className="space-y-1">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-accent text-accent-foreground border border-border-strong">
                                            {parsedMateriaPreview.categoria}
                                        </span>
                                        <p className="text-xs font-semibold text-foreground leading-snug">
                                            {parsedMateriaPreview.detalle}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-xs font-semibold text-foreground leading-snug">
                                        {parsedMateriaPreview.detalle}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </SheetBody>

                {/* Botones de Acción */}
                <SheetFooter className="px-5 sm:px-6 py-4 mt-0 border-t border-border-subtle bg-card flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="rounded-xl border-border hover:bg-surface-hover text-foreground-soft text-xs sm:text-sm cursor-pointer shadow-2xs w-full sm:w-auto"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={isSubmitting}
                        className="bg-primary-deep hover:bg-primary-deep-hover text-white font-semibold rounded-xl text-xs sm:text-sm px-5 py-2.5 flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] transition-all w-full sm:w-auto"
                    >
                        <CalendarPlus className="w-4 h-4 text-accent-hover" />
                        <span>{isSubmitting ? "Agendando..." : "Agendar Cita UGD"}</span>
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
