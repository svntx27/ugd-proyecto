"use client";

import React from "react";
import {
    Loader2,
    Eye,
    Edit,
    Trash2,
    ChevronsLeft,
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
} from "lucide-react";
import { Appointment, Representative } from "@/services/appointment.service";
import { CustomSelect } from "@/components/ui/custom-select";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { parseMotivoCita } from "@/lib/motivos-cita";
import { getAppointmentRoleMeta } from "@/lib/role-badge.helper";

export interface PageSizeOption {
    value: string;
    label: string;
}

export interface CitasHistoryTableProps {
    loading: boolean;
    appointments: Appointment[];
    totalItems: number;
    activeFiltersCount: number;
    paginatedAppointments: Appointment[];
    visibleRangeStart: number;
    visibleRangeEnd: number;
    pageSize: number;
    pageSizeOptions: PageSizeOption[];
    onPageSizeChange: (size: number) => void;
    safeCurrentPage: number;
    totalPages: number;
    paginationNumbers: (number | "ellipsis")[];
    onPageChange: (page: number) => void;
    onViewAppointment: (app: Appointment) => void;
    onRescheduleAppointment: (app: Appointment) => void;
    onCancelAppointment: (app: Appointment) => void;
    getNormalizedDate: (fecha?: string) => string;
    getNormalizedTime: (hora?: string | number) => string;
    representativesById?: Map<string, Representative>;
}

export function CitasHistoryTable({
    loading,
    appointments,
    totalItems,
    activeFiltersCount,
    paginatedAppointments,
    visibleRangeStart,
    visibleRangeEnd,
    pageSize,
    pageSizeOptions,
    onPageSizeChange,
    safeCurrentPage,
    totalPages,
    paginationNumbers,
    onPageChange,
    onViewAppointment,
    onRescheduleAppointment,
    onCancelAppointment,
    getNormalizedDate,
    getNormalizedTime,
    representativesById,
}: CitasHistoryTableProps) {
    if (loading) {
        return (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-subtle bg-card rounded-b-2xl">
                <Loader2 className="w-7 h-7 animate-spin text-primary" />
                <span className="text-sm font-medium">Cargando historial de citas UGD...</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col bg-card rounded-b-2xl">
            {/* Contenedor de Tabla (sin scroll horizontal en escritorio con lg:table-fixed) */}
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full lg:table-fixed text-left border-collapse">
                    <thead className="sticky top-0 z-10">
                        <tr className="border-b border-border bg-surface-subtle/80 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                            <th className="px-3.5 py-2.5 lg:w-[68px]">ID</th>
                            <th className="px-3 py-2.5 lg:w-[17%]">Representante</th>
                            <th className="px-3 py-2.5 lg:w-[29%]">Motivo / Trámite</th>
                            <th className="px-3 py-2.5 lg:w-[21%]">Solicitante</th>
                            <th className="px-3 py-2.5 lg:w-[112px]">Fecha y Hora</th>
                            <th className="px-3 py-2.5 lg:w-[112px]">Estado</th>
                            <th className="px-3.5 py-2.5 lg:w-[108px] text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-xs sm:text-sm">
                        {paginatedAppointments.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="text-center py-16 text-muted-subtle text-sm">
                                    No se encontraron citas presenciales con los criterios seleccionados.
                                </td>
                            </tr>
                        ) : (
                            paginatedAppointments.map((app) => {
                                const statusMeta = getAppointmentStatusMeta(app.estado);
                                const isActive = statusMeta.code === "ACTIVE";
                                const roleMeta = getAppointmentRoleMeta(app, representativesById);
                                const motivo = parseMotivoCita(app.materia);

                                return (
                                    <tr key={app.id} className="hover:bg-surface-subtle/50 transition-colors">
                                        <td className="px-3.5 py-3 align-middle">
                                            <span className="font-mono text-[11px] font-semibold text-primary bg-surface-subtle border border-border px-1.5 py-0.5 rounded-md inline-block">
                                                #{app.id}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 align-middle font-semibold text-foreground text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                    className={`w-2 h-2 rounded-full shrink-0 ${roleMeta.dotClass}`}
                                                    title={roleMeta.label}
                                                />
                                                <span
                                                    className="truncate"
                                                    title={app.representative_nombre || app.lab_nombre || `UGD #${app.representative_id || app.lab_id}`}
                                                >
                                                    {app.representative_nombre || app.lab_nombre || `UGD #${app.representative_id || app.lab_id}`}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 align-middle text-foreground-soft" title={app.materia}>
                                            {motivo.hasCategoria && motivo.categoria ? (
                                                <div className="space-y-0.5 min-w-0">
                                                    <span className="inline-block max-w-full truncate px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-accent text-accent-foreground border border-border-strong">
                                                        {motivo.categoria}
                                                    </span>
                                                    <p className="text-xs text-foreground font-medium line-clamp-2 leading-snug">
                                                        {motivo.detalle}
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="text-xs truncate">{motivo.detalle || app.materia}</p>
                                            )}
                                        </td>
                                        <td className="px-3 py-3 align-middle text-xs">
                                            <div className="min-w-0">
                                                <div className="font-semibold text-foreground flex items-center gap-1.5 min-w-0">
                                                    <span
                                                        className="truncate"
                                                        title={app.usuario_nombre || app.user_nombre || "Estudiante"}
                                                    >
                                                        {app.usuario_nombre || app.user_nombre || "Estudiante"}
                                                    </span>
                                                    {app.participants && app.participants.length > 0 && (
                                                        <span
                                                            title={`Acompañantes: ${app.participants.map((p) => p.nombre).join(", ")}`}
                                                            className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-info-bg text-info border border-info-border shrink-0"
                                                        >
                                                            +{app.participants.length} {app.participants.length === 1 ? "acomp." : "acomps."}
                                                        </span>
                                                    )}
                                                </div>
                                                <div
                                                    className="text-[11px] text-muted-subtle truncate"
                                                    title={app.usuario_email || app.user_email || ""}
                                                >
                                                    {app.usuario_email || app.user_email || ""}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                                            <div className="font-mono text-xs text-foreground-muted leading-tight">
                                                {getNormalizedDate(app.fecha)}
                                            </div>
                                            <div className="font-mono text-xs font-bold text-foreground mt-0.5 leading-tight">
                                                {getNormalizedTime(app.hora_inicio)} <span className="text-[10px] font-normal text-muted-subtle">HS</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                                {statusMeta.label}
                                            </span>
                                        </td>
                                        <td className="px-3.5 py-3 align-middle text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => onViewAppointment(app)}
                                                    className="p-1.5 bg-card hover:bg-accent text-muted-foreground hover:text-accent-foreground rounded-lg transition-colors border border-border hover:border-border-strong cursor-pointer"
                                                    title="Ver ficha completa"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                {isActive && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => onRescheduleAppointment(app)}
                                                            className="p-1.5 bg-card hover:bg-role-director-bg text-muted-foreground hover:text-role-director rounded-lg transition-colors border border-border hover:border-role-director-border cursor-pointer"
                                                            title="Reagendar"
                                                        >
                                                            <Edit className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onCancelAppointment(app)}
                                                            className="p-1.5 bg-card hover:bg-destructive-bg text-muted-foreground hover:text-destructive-text rounded-lg transition-colors border border-border hover:border-destructive-border cursor-pointer"
                                                            title="Cancelar"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pie Unificado: Resultados + Tamaño de Página + Paginación */}
            <div className="px-4 py-3 border-t border-border bg-surface-subtle/40 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-muted">
                    <span>
                        Mostrando <span className="font-bold text-foreground">{visibleRangeStart}</span> -{" "}
                        <span className="font-bold text-foreground">{visibleRangeEnd}</span> de{" "}
                        <span className="font-bold text-foreground">{totalItems}</span>{" "}
                        {totalItems === 1 ? "cita" : "citas"}
                        {activeFiltersCount > 0 && appointments.length !== totalItems && (
                            <span className="text-muted-foreground ml-1">
                                (filtradas de {appointments.length})
                            </span>
                        )}
                    </span>

                    <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground whitespace-nowrap">Mostrar:</span>
                        <div className="w-32">
                            <CustomSelect
                                value={String(pageSize)}
                                onChange={(val) => onPageSizeChange(Number(val))}
                                options={pageSizeOptions}
                                size="sm"
                                align="left"
                            />
                        </div>
                    </div>
                </div>

                {totalItems > 0 && (
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                            Pág. <span className="font-semibold text-foreground">{safeCurrentPage}</span> /{" "}
                            <span className="font-semibold text-foreground">{totalPages}</span>
                        </span>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => onPageChange(1)}
                                disabled={safeCurrentPage <= 1}
                                className="p-1.5 rounded-lg border border-border bg-card text-foreground-muted hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                                title="Primera página"
                            >
                                <ChevronsLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
                                disabled={safeCurrentPage <= 1}
                                className="p-1.5 rounded-lg border border-border bg-card text-foreground-muted hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                                title="Página anterior"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>

                            {paginationNumbers.map((item, idx) =>
                                item === "ellipsis" ? (
                                    <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-muted-subtle">
                                        ...
                                    </span>
                                ) : (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => onPageChange(item)}
                                        className={`min-w-7 h-7 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                            safeCurrentPage === item
                                                ? "bg-primary text-white border-primary"
                                                : "bg-card text-foreground-muted border-border hover:bg-surface-hover hover:text-foreground"
                                        }`}
                                    >
                                        {item}
                                    </button>
                                )
                            )}

                            <button
                                type="button"
                                onClick={() => onPageChange(Math.min(totalPages, safeCurrentPage + 1))}
                                disabled={safeCurrentPage >= totalPages}
                                className="p-1.5 rounded-lg border border-border bg-card text-foreground-muted hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                                title="Página siguiente"
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onPageChange(totalPages)}
                                disabled={safeCurrentPage >= totalPages}
                                className="p-1.5 rounded-lg border border-border bg-card text-foreground-muted hover:bg-surface-hover disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                                title="Última página"
                            >
                                <ChevronsRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
