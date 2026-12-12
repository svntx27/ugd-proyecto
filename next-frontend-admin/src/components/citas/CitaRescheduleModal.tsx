"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    CalendarClock,
    Clock,
    Calendar,
    Building2,
    CheckCircle2,
    Loader2,
    UserCheck,
} from "lucide-react";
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
import { CustomSelect } from "@/components/ui/custom-select";
import { Appointment, Representative } from "@/services/appointment.service";
import { parseMotivoCita } from "@/lib/motivos-cita";

export interface SlotOption {
    value: string;
    label: string;
    sublabel?: string;
}

export interface CitaRescheduleModalProps {
    isOpen: boolean;
    appointment: Appointment | null;
    onClose: () => void;
    onConfirm: (date: string, slot: string, representative_id?: number) => Promise<void> | void;
    isSubmitting: boolean;
    slotOptions: SlotOption[];
    representatives?: Representative[];
    getNormalizedDate: (fecha?: string) => string;
    getNormalizedTime: (hora?: string | number) => string;
}

export function CitaRescheduleModal({
    isOpen,
    appointment,
    onClose,
    onConfirm,
    isSubmitting,
    slotOptions,
    representatives = [],
    getNormalizedDate,
    getNormalizedTime,
}: CitaRescheduleModalProps) {
    const defaultSlot = slotOptions[0]?.value || "08:00";
    const [newDate, setNewDate] = useState("");
    const [newSlot, setNewSlot] = useState(defaultSlot);
    const [newRepId, setNewRepId] = useState<number | undefined>(undefined);

    useEffect(() => {
        if (appointment) {
            setNewDate(getNormalizedDate(appointment.fecha));
            setNewSlot(getNormalizedTime(appointment.hora_inicio) || slotOptions[0]?.value || "08:00");
            setNewRepId(appointment.representative_id || appointment.lab_id);
        }
    }, [appointment, getNormalizedDate, getNormalizedTime, slotOptions]);

    const repOptions = useMemo(() => {
        return representatives
            .filter((rep) => rep.userIsActive !== false) // Solo representantes con cuenta de acceso activa
            .map((rep) => ({
                value: String(rep.id),
                label: `${rep.nombre || rep.name || "Funcionario UGD"} (${rep.title || "Representante"})`,
                sublabel: rep.estado === "pausado" ? "Atención Interna / Dirección (No visible a estudiantes)" : undefined,
            }));
    }, [representatives]);

    if (!appointment) return null;

    const motivo = parseMotivoCita(appointment.materia);

    const handleSubmit = () => {
        if (!newDate || !newSlot) return;
        onConfirm(newDate, newSlot, newRepId);
    };

    return (
        <Sheet open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()} preventClose={isSubmitting}>
            <SheetContent size="lg" className="p-0 overflow-hidden">
                <SheetHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 mb-0 border-b border-border-subtle pr-12">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 sm:p-3 rounded-2xl bg-role-director-bg border border-role-director-border text-role-director shadow-2xs shrink-0">
                            <CalendarClock className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <SheetTitle className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                                Reagendar Cita Presencial
                            </SheetTitle>
                            <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                                Asigna una nueva fecha y horario para el turno del estudiante.
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                <SheetBody className="px-5 sm:px-6 py-4 space-y-4">
                    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-border shadow-2xs space-y-2">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                            Turno Programado Actual
                        </span>
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5" title={appointment.materia}>
                                {motivo.hasCategoria && motivo.categoria && (
                                    <span className="inline-block max-w-full truncate px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-accent text-accent-foreground border border-border-strong">
                                        {motivo.categoria}
                                    </span>
                                )}
                                <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                                    {motivo.detalle || appointment.materia}
                                </p>
                                <p className="text-xs text-foreground-muted truncate mt-0.5">
                                    {appointment.usuario_nombre || appointment.user_nombre || "Estudiante"} •{" "}
                                    {appointment.representative_nombre || appointment.lab_nombre}
                                </p>
                            </div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-foreground-muted bg-surface-subtle px-2.5 py-1 rounded-lg border border-border shrink-0">
                                <Clock className="w-3.5 h-3.5 text-primary" />
                                {getNormalizedDate(appointment.fecha)} • {getNormalizedTime(appointment.hora_inicio)}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground-soft uppercase tracking-wider flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-primary" />
                                <span>Nueva Fecha</span>
                            </label>
                            <input
                                type="date"
                                value={newDate}
                                onChange={(e) => setNewDate(e.target.value)}
                                className="w-full bg-white border border-border focus:border-primary focus:ring-2 focus:ring-accent p-2.5 rounded-xl text-foreground text-xs sm:text-sm font-medium outline-none transition-all shadow-2xs"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground-soft uppercase tracking-wider flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-primary" />
                                <span>Nuevo Horario (30 min)</span>
                            </label>
                            <CustomSelect
                                value={newSlot}
                                onChange={setNewSlot}
                                options={slotOptions}
                                placeholder="Seleccione turno..."
                                align="right"
                            />
                        </div>
                    </div>

                    {repOptions.length > 0 && (
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground-soft uppercase tracking-wider flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-primary" />
                                <span>Delegar o Reasignar a Funcionario UGD</span>
                            </label>
                            <CustomSelect
                                value={newRepId ? String(newRepId) : ""}
                                onChange={(val) => setNewRepId(val ? Number(val) : undefined)}
                                options={repOptions}
                                placeholder="Seleccione funcionario asignado..."
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Permite delegar la atención presencial al Director UGD o a otro analista. El estudiante verá al funcionario actualizado en su portal.
                            </p>
                        </div>
                    )}

                    <div className="p-3 rounded-xl bg-surface-subtle border border-border text-[11px] text-foreground-muted flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>La cita mantendrá la sede en la Unidad de Gestión de Doctorados.</span>
                    </div>
                </SheetBody>

                <SheetFooter className="px-5 sm:px-6 py-4 mt-0 gap-2 border-t border-border-subtle bg-card flex-col-reverse sm:flex-row sm:items-center sm:justify-end">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="rounded-xl border-border hover:bg-surface-subtle text-xs font-medium w-full sm:w-auto"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="bg-primary hover:bg-primary-hover text-white font-medium rounded-xl text-xs sm:text-sm px-5 py-2.5 flex items-center justify-center gap-2 shadow-xs w-full sm:w-auto"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Guardando...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-4 h-4" /> Guardar Cambios
                            </>
                        )}
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
