"use client";

import React from "react";
import {
    Loader2,
    FileSpreadsheet,
    Globe2,
    Building2,
    BookOpen,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    AlertTriangle,
    Layers,
} from "lucide-react";
import {
    type DoctorandoReportRow,
    formatExpedienteStatus,
    formatDevengamientoStatus,
} from "@/services/report.service";
import {
    getGroupValue,
    type ReportGroupBy,
} from "@/hooks/useDoctorandosReport";
import { Button } from "@/components/ui/button";

export interface ReportResultsTableProps {
    loading: boolean;
    filteredRows: DoctorandoReportRow[];
    paginatedRows: DoctorandoReportRow[];
    groupBy: ReportGroupBy;
    groupCounts: Map<string, number>;
    currentPage: number;
    pageSize: number;
    totalPages: number;
    hasActiveFilters: boolean;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    onResetFilters: () => void;
    onOpenStudentProfile: (profileId: string) => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50];

function getExpedienteBadgeClass(status?: string | null): string {
    switch (status) {
        case "GRADUADO":
        case "DEVENGADO":
            return "bg-success-bg text-success border-success-border";
        case "EN_ESTUDIOS":
        case "EN_DEVENGAMIENTO":
            return "bg-accent text-accent-foreground border-border-strong";
        case "EN_COBRO":
        case "DESTITUIDO":
        case "RENUNCIA":
        case "SUSPENDIDO":
            return "bg-destructive-bg text-destructive border-destructive-border";
        default:
            return "bg-surface-subtle text-muted-foreground border-border";
    }
}

export function ReportResultsTable({
    loading,
    filteredRows,
    paginatedRows,
    groupBy,
    groupCounts,
    currentPage,
    pageSize,
    totalPages,
    hasActiveFilters,
    onPageChange,
    onPageSizeChange,
    onResetFilters,
    onOpenStudentProfile,
}: ReportResultsTableProps) {
    if (loading) {
        return (
            <div className="py-12 text-center bg-card rounded-b-2xl">
                <div className="inline-flex items-center gap-2.5 text-primary font-medium text-xs sm:text-sm">
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                    <span>Cargando padrón consolidado de doctorandos...</span>
                </div>
            </div>
        );
    }

    if (filteredRows.length === 0) {
        return (
            <div className="py-12 px-6 text-center bg-card rounded-b-2xl space-y-3">
                <div className="w-11 h-11 rounded-xl bg-surface-subtle text-muted-foreground flex items-center justify-center mx-auto">
                    <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                    No se encontraron doctorandos para este criterio
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {hasActiveFilters
                        ? "Prueba ajustando o limpiando los filtros aplicados para ampliar el listado."
                        : "Aún no existen registros de doctorandos disponibles para reportería."}
                </p>
                {hasActiveFilters && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onResetFilters}
                        className="rounded-xl mt-2 text-xs cursor-pointer"
                    >
                        Restablecer filtros
                    </Button>
                )}
            </div>
        );
    }

    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, filteredRows.length);

    return (
        <div className="bg-card rounded-b-2xl">
            {/* 1. Vista Desktop (Tabla) */}
            <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-border bg-surface-subtle/70 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                            <th className="py-3 px-5">Estudiante Doctorando</th>
                            <th className="py-3 px-4">Facultad / Carrera UCE</th>
                            <th className="py-3 px-4">Universidad / País Destino</th>
                            <th className="py-3 px-4">Financiamiento</th>
                            <th className="py-3 px-4 text-center">Expediente</th>
                            <th className="py-3 px-5 text-right">Ficha</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm text-foreground">
                        {paginatedRows.map((row, idx) => {
                            const currentGroup =
                                groupBy !== "none" ? getGroupValue(row, groupBy) : "";
                            const prevGroup =
                                groupBy !== "none" && idx > 0
                                    ? getGroupValue(paginatedRows[idx - 1], groupBy)
                                    : null;
                            const showGroupHeader =
                                groupBy !== "none" && currentGroup !== prevGroup;

                            return (
                                <React.Fragment key={row.id}>
                                    {showGroupHeader && (
                                        <tr className="bg-accent/60 border-y border-border">
                                            <td colSpan={6} className="py-2 px-5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 text-xs font-bold text-accent-foreground">
                                                        <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                                                        <span>{currentGroup}</span>
                                                    </div>
                                                    <span className="text-[11px] font-semibold bg-card text-foreground-muted border border-border px-2 py-0.5 rounded-full tabular-nums">
                                                        {groupCounts.get(currentGroup) || 0}{" "}
                                                        {(groupCounts.get(currentGroup) || 0) === 1
                                                            ? "estudiante"
                                                            : "estudiantes"}
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                    <tr className="hover:bg-surface-subtle/50 transition-colors group">
                                        {/* Estudiante */}
                                        <td className="py-3 px-5">
                                            <div
                                                onClick={() =>
                                                    onOpenStudentProfile(row.profileId)
                                                }
                                                className="cursor-pointer group/student"
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold text-foreground group-hover/student:text-primary group-hover/student:underline transition-colors">
                                                        {row.apellidos} {row.nombres}
                                                    </span>
                                                    {row.tieneAlertaLegal && (
                                                        <span
                                                            title="Expediente con alerta legal"
                                                            className="text-destructive shrink-0"
                                                        >
                                                            <AlertTriangle className="w-3.5 h-3.5" />
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono mt-0.5">
                                                    <span>CI: {row.cedula}</span>
                                                    <span className="text-border">•</span>
                                                    <span className="truncate max-w-[200px]">
                                                        {row.correoInstitucional}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Facultad / Carrera */}
                                        <td className="py-3.5 px-4">
                                            <div className="max-w-[230px]">
                                                <p
                                                    className="text-xs font-semibold text-foreground truncate"
                                                    title={row.facultad || "Sin facultad"}
                                                >
                                                    {row.facultad || "Sin facultad"}
                                                </p>
                                                <p
                                                    className="text-[11px] text-muted-foreground truncate mt-0.5"
                                                    title={row.carrera || "Sin carrera"}
                                                >
                                                    {row.carrera || "Sin carrera registrada"}
                                                </p>
                                            </div>
                                        </td>

                                        {/* Universidad / País */}
                                        <td className="py-3.5 px-4">
                                            <div className="max-w-[260px]">
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                                    <span
                                                        className="truncate"
                                                        title={
                                                            row.institucionDestino ||
                                                            "Sin universidad"
                                                        }
                                                    >
                                                        {row.institucionDestino ||
                                                            "Sin universidad registrada"}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                                                    <Globe2 className="w-3 h-3 shrink-0" />
                                                    <span className="truncate">
                                                        {row.paisDestino || "Sin país"}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Financiamiento */}
                                        <td className="py-3.5 px-4">
                                            <span className="text-xs font-medium text-foreground-soft">
                                                {row.tipoFinanciamiento || "—"}
                                            </span>
                                            {row.estadoDevengamiento && (
                                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                                    Dev.:{" "}
                                                    {formatDevengamientoStatus(
                                                        row.estadoDevengamiento
                                                    )}
                                                </p>
                                            )}
                                        </td>

                                        {/* Estado Expediente */}
                                        <td className="py-3.5 px-4 text-center">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getExpedienteBadgeClass(
                                                    row.estadoExpediente
                                                )}`}
                                            >
                                                {formatExpedienteStatus(row.estadoExpediente)}
                                            </span>
                                        </td>

                                        {/* Acción */}
                                        <td className="py-3.5 px-5 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onOpenStudentProfile(row.profileId)
                                                }
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary bg-surface-subtle hover:bg-accent border border-border transition-colors cursor-pointer"
                                                title="Abrir ficha completa"
                                            >
                                                <span>Ver</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </button>
                                        </td>
                                    </tr>
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* 2. Vista Móvil / Tablet (Tarjetas responsivas) */}
            <div className="lg:hidden divide-y divide-border-subtle">
                {paginatedRows.map((row, idx) => {
                    const currentGroup =
                        groupBy !== "none" ? getGroupValue(row, groupBy) : "";
                    const prevGroup =
                        groupBy !== "none" && idx > 0
                            ? getGroupValue(paginatedRows[idx - 1], groupBy)
                            : null;
                    const showGroupHeader =
                        groupBy !== "none" && currentGroup !== prevGroup;

                    return (
                        <React.Fragment key={row.id}>
                            {showGroupHeader && (
                                <div className="bg-accent/60 px-4 py-2 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-accent-foreground truncate">
                                        <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span className="truncate">{currentGroup}</span>
                                    </div>
                                    <span className="text-[11px] font-semibold bg-card text-foreground-muted border border-border px-2 py-0.5 rounded-full shrink-0">
                                        {groupCounts.get(currentGroup) || 0}
                                    </span>
                                </div>
                            )}

                            <div className="p-4 space-y-2.5 hover:bg-surface-subtle/50 transition-colors">
                                <div className="flex items-start justify-between gap-2">
                                    <div
                                        onClick={() => onOpenStudentProfile(row.profileId)}
                                        className="min-w-0 cursor-pointer"
                                    >
                                        <p className="text-sm font-bold text-foreground truncate">
                                            {row.apellidos} {row.nombres}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground font-mono">
                                            CI: {row.cedula}
                                        </p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${getExpedienteBadgeClass(
                                            row.estadoExpediente
                                        )}`}
                                    >
                                        {formatExpedienteStatus(row.estadoExpediente)}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-foreground-muted">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span className="truncate">
                                            {row.institucionDestino || "Sin universidad"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Globe2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                        <span className="truncate">
                                            {row.paisDestino || "Sin país"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 min-w-0 sm:col-span-2">
                                        <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                        <span className="truncate">
                                            {row.facultad || "Sin facultad"}
                                            {row.carrera ? ` — ${row.carrera}` : ""}
                                        </span>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-muted-foreground truncate">
                                        {row.tipoFinanciamiento || "Sin financiamiento"}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onOpenStudentProfile(row.profileId)}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer shrink-0"
                                    >
                                        <span>Ver ficha</span>
                                        <ExternalLink className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}
            </div>

            {/* 3. Pie de Paginación integrado */}
            <div className="px-4 sm:px-5 py-3 border-t border-border bg-surface-subtle/40 rounded-b-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground tabular-nums">
                    Mostrando{" "}
                    <strong className="text-foreground">
                        {startItem}–{endItem}
                    </strong>{" "}
                    de <strong className="text-foreground">{filteredRows.length}</strong>{" "}
                    {filteredRows.length === 1 ? "doctorando" : "doctorandos"}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                    {/* Selector de tamaño de página */}
                    <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-muted-foreground font-medium">
                            Filas:
                        </span>
                        <div className="flex items-center gap-0.5 bg-surface-hover p-0.5 rounded-lg border border-border">
                            {PAGE_SIZE_OPTIONS.map((size) => (
                                <button
                                    key={size}
                                    type="button"
                                    onClick={() => onPageSizeChange(size)}
                                    className={`px-2 py-0.5 text-[11px] rounded-md transition-all font-semibold cursor-pointer ${
                                        pageSize === size
                                            ? "bg-white text-accent-foreground shadow-2xs"
                                            : "text-foreground-muted hover:text-accent-foreground"
                                    }`}
                                >
                                    {size}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Controles Anterior / Páginas / Siguiente */}
                    <div className="flex items-center gap-1 shrink-0">
                        <button
                            type="button"
                            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                            disabled={currentPage <= 1}
                            className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface-hover text-foreground-soft disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            title="Página anterior"
                            aria-label="Página anterior"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-1 px-0.5">
                            {Array.from({ length: totalPages }).map((_, idx) => {
                                const pageNum = idx + 1;
                                if (
                                    totalPages > 5 &&
                                    pageNum !== 1 &&
                                    pageNum !== totalPages &&
                                    Math.abs(pageNum - currentPage) > 1
                                ) {
                                    if (pageNum === 2 || pageNum === totalPages - 1) {
                                        return (
                                            <span
                                                key={pageNum}
                                                className="text-muted-subtle px-1 text-[11px]"
                                            >
                                                ...
                                            </span>
                                        );
                                    }
                                    return null;
                                }

                                return (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => onPageChange(pageNum)}
                                        className={`w-7 h-7 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                            currentPage === pageNum
                                                ? "bg-primary text-white shadow-2xs"
                                                : "bg-white border border-border text-foreground-soft hover:bg-surface-hover"
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage >= totalPages}
                            className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface-hover text-foreground-soft disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            title="Página siguiente"
                            aria-label="Página siguiente"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
