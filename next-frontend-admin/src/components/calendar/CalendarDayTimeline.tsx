"use client";

import React from "react";
import { History, CheckCircle2, Clock, User, Plus } from "lucide-react";
import { Appointment, Representative } from "@/services/appointment.service";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { getCurrentSlot } from "@/lib/schedule.helper";
import { parseMotivoCita } from "@/lib/motivos-cita";
import { getAppointmentRoleMeta } from "@/lib/role-badge.helper";

export interface CalendarDayTimelineProps {
    isToday: boolean;
    pastSlotsCount: number;
    showPastTodaySlots: boolean;
    onToggleShowPastSlots: () => void;
    baseTimeSlots: string[];
    filteredTimeSlots: string[];
    slotAppointmentsMap: Record<string, Appointment[]>;
    dayAppointmentsCount: number;
    liveNow: Date;
    onOpenModal: (date?: Date, slot?: string) => void;
    onOpenViewModal: (app: Appointment) => void;
    onNextDay: () => void;
    onResetShiftFilter: () => void;
    currentViewDate: Date;
    slotInterval?: number;
    endHour?: string;
    representativesById?: Map<string, Representative>;
}

export function CalendarDayTimeline({
    isToday,
    pastSlotsCount,
    showPastTodaySlots,
    onToggleShowPastSlots,
    baseTimeSlots,
    filteredTimeSlots,
    slotAppointmentsMap,
    dayAppointmentsCount,
    liveNow,
    onOpenModal,
    onOpenViewModal,
    onNextDay,
    onResetShiftFilter,
    currentViewDate,
    slotInterval = 30,
    endHour = "16:00",
    representativesById,
}: CalendarDayTimelineProps) {
    return (
        <div className="flex-1 overflow-hidden bg-card flex flex-col relative">
            {/* Aviso plano de Franjas Transcurridas en Hoy */}
            {isToday && pastSlotsCount > 0 && (
                <div className="px-4 sm:px-5 py-2 bg-surface-subtle/50 border-b border-border-subtle flex items-center justify-between gap-3 text-xs text-foreground-muted">
                    <div className="flex items-center gap-2 min-w-0">
                        <History className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">
                            {showPastTodaySlots
                                ? "Mostrando todas las franjas de hoy (incluyendo turnos transcurridos)"
                                : `${pastSlotsCount} ${
                                      pastSlotsCount === 1
                                          ? "franja anterior oculta"
                                          : "franjas anteriores ocultas"
                                  }`}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onToggleShowPastSlots}
                        className="font-semibold text-xs text-primary hover:text-primary-deep-hover hover:underline cursor-pointer shrink-0 transition-colors"
                    >
                        {showPastTodaySlots ? "Ocultar transcurridas" : "Ver transcurridas"}
                    </button>
                </div>
            )}

            <div className="overflow-y-auto flex-1 divide-y divide-border-subtle relative no-scrollbar">
                {isToday && baseTimeSlots.length === 0 ? (
                    <div className="py-16 px-4 text-center flex flex-col items-center justify-center space-y-3 my-auto">
                        <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center text-primary-deep">
                            <CheckCircle2 className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h4 className="font-bold text-foreground text-sm sm:text-base">
                                Jornada de atención de hoy finalizada
                            </h4>
                            <p className="text-xs text-muted-foreground max-w-md mt-1">
                                La jornada presencial de hoy concluyó a las {endHour} HS. Todos los turnos han transcurrido.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button
                                type="button"
                                onClick={onToggleShowPastSlots}
                                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-surface-subtle hover:bg-surface-hover text-foreground-soft transition-colors cursor-pointer"
                            >
                                Ver citas de hoy ({dayAppointmentsCount})
                            </button>
                            <button
                                type="button"
                                onClick={onNextDay}
                                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-primary-deep hover:bg-primary-deep-hover text-white transition-colors cursor-pointer"
                            >
                                Ver agenda de mañana →
                            </button>
                        </div>
                    </div>
                ) : filteredTimeSlots.length === 0 ? (
                    <div className="py-14 text-center text-muted-foreground">
                        <Clock className="w-7 h-7 text-muted-subtle mx-auto mb-2 opacity-60" />
                        <p className="text-xs sm:text-sm font-medium">
                            No hay citas agendadas con el filtro seleccionado
                        </p>
                        <button
                            type="button"
                            onClick={onResetShiftFilter}
                            className="mt-2.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                            Ver todos los horarios disponibles
                        </button>
                    </div>
                ) : (
                    filteredTimeSlots.map((slot) => {
                        const appointmentsInSlot = slotAppointmentsMap[slot] || [];
                        const hasAppointments = appointmentsInSlot.length > 0;

                        const isCurrentHourSlot =
                            isToday &&
                            slot === getCurrentSlot(liveNow, slotInterval);

                        return (
                            <div
                                key={slot}
                                onClick={() => {
                                    if (!hasAppointments) {
                                        onOpenModal(currentViewDate, slot);
                                    }
                                }}
                                className={`px-4 sm:px-5 py-2.5 flex items-start gap-3 sm:gap-5 transition-colors group/slot ${
                                    isCurrentHourSlot
                                        ? "bg-accent/20"
                                        : !hasAppointments
                                        ? "hover:bg-surface-subtle/60 cursor-pointer"
                                        : ""
                                }`}
                            >
                                {/* Columna de Hora Limpia */}
                                <div className="w-14 sm:w-16 shrink-0 flex flex-col items-start pt-0.5 select-none">
                                    <div className="flex items-center gap-1.5">
                                        <span
                                            className={`font-mono font-semibold text-xs sm:text-sm ${
                                                hasAppointments || isCurrentHourSlot
                                                    ? "text-foreground"
                                                    : "text-muted-foreground"
                                            }`}
                                        >
                                            {slot}
                                        </span>
                                        {isCurrentHourSlot && (
                                            <span
                                                className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"
                                                title="Franja horaria actual"
                                            />
                                        )}
                                    </div>
                                    {isCurrentHourSlot && (
                                        <span className="text-[9px] font-bold text-primary-deep uppercase tracking-wider mt-0.5">
                                            Ahora
                                        </span>
                                    )}
                                </div>

                                {/* Columna de Contenido */}
                                <div className="flex-1 min-w-0">
                                    {hasAppointments ? (
                                        <div className="space-y-2">
                                            {appointmentsInSlot.map((app) => {
                                                const statusMeta = getAppointmentStatusMeta(app.estado);
                                                const roleMeta = getAppointmentRoleMeta(app, representativesById);
                                                const motivo = parseMotivoCita(app.materia);
                                                return (
                                                    <div
                                                        key={app.id}
                                                        onClick={() => onOpenViewModal(app)}
                                                        className={`px-3.5 py-2.5 rounded-xl bg-surface-subtle/60 hover:bg-accent/50 border-l-4 ${roleMeta.leftBorderClass} transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 group/card`}
                                                    >
                                                        <div className="space-y-1 min-w-0 flex-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                {motivo.hasCategoria && motivo.categoria && (
                                                                    <span
                                                                        className="inline-block max-w-full truncate px-1.5 py-0.5 rounded text-[10px] font-semibold bg-card text-muted-foreground border border-border-subtle"
                                                                        title={motivo.categoria}
                                                                    >
                                                                        {motivo.categoria}
                                                                    </span>
                                                                )}
                                                                <span
                                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${statusMeta.badgeClass}`}
                                                                >
                                                                    <span
                                                                        className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                                                                    />
                                                                    {statusMeta.label}
                                                                </span>
                                                            </div>

                                                            <h4
                                                                className="font-semibold text-foreground text-xs sm:text-sm leading-snug line-clamp-2"
                                                                title={app.materia}
                                                            >
                                                                {motivo.detalle || app.materia}
                                                            </h4>

                                                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-muted-foreground">
                                                                <span className="inline-flex items-center gap-1 text-foreground-soft font-medium min-w-0">
                                                                    <User className="w-3 h-3 text-muted-subtle shrink-0" />
                                                                    <span className="truncate max-w-[160px] sm:max-w-none">
                                                                        {app.usuario_nombre || "Doctorando"}
                                                                    </span>
                                                                </span>
                                                                <span className="text-border-strong">·</span>
                                                                <span
                                                                    className={`inline-flex items-center gap-1.5 font-medium truncate max-w-[180px] sm:max-w-none ${roleMeta.textClass}`}
                                                                    title={roleMeta.label}
                                                                >
                                                                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${roleMeta.dotClass}`} />
                                                                    <span className="truncate">
                                                                        {app.representative_nombre ||
                                                                            `Rep: ${app.representative_id || app.lab_id}`}
                                                                    </span>
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center justify-end shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    onOpenViewModal(app);
                                                                }}
                                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-foreground-muted group-hover/card:text-primary group-hover/card:bg-card transition-colors cursor-pointer"
                                                            >
                                                                Ver detalles
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        /* Fila Disponible Limpia (acción discreta al hacer hover) */
                                        <div className="min-h-[28px] flex items-center justify-between gap-2 text-xs">
                                            <span className="text-[11px] text-muted-subtle/60 group-hover/slot:text-muted-foreground transition-colors">
                                                Disponible
                                            </span>
                                            <span className="opacity-100 sm:opacity-0 sm:group-hover/slot:opacity-100 transition-opacity font-semibold text-primary inline-flex items-center gap-1 text-[11px] shrink-0">
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Agendar</span>
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
