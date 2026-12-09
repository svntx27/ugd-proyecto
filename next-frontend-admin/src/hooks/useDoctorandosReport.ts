"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
    ReportService,
    DoctorandoReportRow,
    AccountStatus,
    formatExpedienteStatus,
    formatDevengamientoStatus,
    formatAccountStatus,
} from "@/services/report.service";
import type { FilterOption } from "@/components/common/FilterSelectDropdown";

export type ReportGroupBy = "none" | "pais" | "universidad" | "facultad";

export interface ReportFilters {
    search: string;
    pais: string;
    universidad: string;
    facultad: string;
    carrera: string;
    estadoExpediente: string;
    financiamiento: string;
    devengamiento: string;
    estadoCuenta: string;
}

export interface ActiveFilterChip {
    key: keyof ReportFilters;
    label: string;
    valueLabel: string;
}

export interface ReportStats {
    total: number;
    totalGeneral: number;
    paisesCount: number;
    universidadesCount: number;
    facultadesCount: number;
    alertasLegalesCount: number;
}

export const INITIAL_REPORT_FILTERS: ReportFilters = {
    search: "",
    pais: "all",
    universidad: "all",
    facultad: "all",
    carrera: "all",
    estadoExpediente: "all",
    financiamiento: "all",
    devengamiento: "all",
    estadoCuenta: "all",
};

const EMPTY_VALUE_KEY = "__EMPTY__";

function normalizeValue(val?: string | null): string {
    const trimmed = (val || "").trim();
    return trimmed.length > 0 ? trimmed : EMPTY_VALUE_KEY;
}

function buildOptions(
    items: DoctorandoReportRow[],
    extractor: (row: DoctorandoReportRow) => string | null | undefined,
    options?: {
        emptyLabel?: string;
        labelFormatter?: (rawKey: string) => string;
    }
): FilterOption[] {
    const counts = new Map<string, number>();

    items.forEach((row) => {
        const key = normalizeValue(extractor(row));
        counts.set(key, (counts.get(key) || 0) + 1);
    });

    const emptyLabel = options?.emptyLabel || "Sin registrar";

    return Array.from(counts.entries())
        .map(([key, count]) => ({
            key,
            label:
                key === EMPTY_VALUE_KEY
                    ? emptyLabel
                    : options?.labelFormatter
                      ? options.labelFormatter(key)
                      : key,
            count,
        }))
        .sort((a, b) => {
            if (a.key === EMPTY_VALUE_KEY) return 1;
            if (b.key === EMPTY_VALUE_KEY) return -1;
            return a.label.localeCompare(b.label, "es", { sensitivity: "base" });
        });
}

export function getGroupValue(row: DoctorandoReportRow, groupBy: ReportGroupBy): string {
    if (groupBy === "pais") return row.paisDestino?.trim() || "Sin país registrado";
    if (groupBy === "universidad") return row.institucionDestino?.trim() || "Sin universidad registrada";
    if (groupBy === "facultad") return row.facultad?.trim() || "Sin facultad registrada";
    return "";
}

export function useDoctorandosReport() {
    const [rows, setRows] = useState<DoctorandoReportRow[]>([]);
    const [generatedAt, setGeneratedAt] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [filters, setFilters] = useState<ReportFilters>(INITIAL_REPORT_FILTERS);
    const [groupBy, setGroupBy] = useState<ReportGroupBy>("none");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const fetchReport = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await ReportService.getDoctorandosReport();
            setRows(res.data || []);
            setGeneratedAt(res.generatedAt || new Date().toISOString());
        } catch (err: any) {
            const message = err?.message || "Error al cargar el reporte de doctorandos";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const updateFilter = useCallback(
        <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => {
            setFilters((prev) => {
                const next = { ...prev, [key]: value };
                // Filtros dependientes: limpiar sub-filtro si cambia el padre
                if (key === "pais" && value !== prev.pais) {
                    next.universidad = "all";
                }
                if (key === "facultad" && value !== prev.facultad) {
                    next.carrera = "all";
                }
                return next;
            });
            setCurrentPage(1);
        },
        []
    );

    const resetFilters = useCallback(() => {
        setFilters(INITIAL_REPORT_FILTERS);
        setGroupBy("none");
        setCurrentPage(1);
    }, []);

    const handleGroupByChange = useCallback((nextGroup: ReportGroupBy) => {
        setGroupBy(nextGroup);
        setCurrentPage(1);
    }, []);

    const handlePageSizeChange = useCallback((nextSize: number) => {
        setPageSize(nextSize);
        setCurrentPage(1);
    }, []);

    // Opciones dinámicas para FilterSelectDropdown (con dependencia País -> Universidad y Facultad -> Carrera)
    const filterOptions = useMemo(() => {
        const rowsForUniversidad =
            filters.pais === "all"
                ? rows
                : rows.filter((r) => normalizeValue(r.paisDestino) === filters.pais);

        const rowsForCarrera =
            filters.facultad === "all"
                ? rows
                : rows.filter((r) => normalizeValue(r.facultad) === filters.facultad);

        return {
            paises: buildOptions(rows, (r) => r.paisDestino, {
                emptyLabel: "Sin país registrado",
            }),
            universidades: buildOptions(rowsForUniversidad, (r) => r.institucionDestino, {
                emptyLabel: "Sin universidad registrada",
            }),
            facultades: buildOptions(rows, (r) => r.facultad, {
                emptyLabel: "Sin facultad registrada",
            }),
            carreras: buildOptions(rowsForCarrera, (r) => r.carrera, {
                emptyLabel: "Sin carrera registrada",
            }),
            estadosExpediente: buildOptions(rows, (r) => r.estadoExpediente, {
                emptyLabel: "Sin expediente",
                labelFormatter: (k) => formatExpedienteStatus(k),
            }),
            financiamientos: buildOptions(rows, (r) => r.tipoFinanciamiento, {
                emptyLabel: "Sin financiamiento",
            }),
            devengamientos: buildOptions(rows, (r) => r.estadoDevengamiento, {
                emptyLabel: "Sin devengamiento",
                labelFormatter: (k) => formatDevengamientoStatus(k),
            }),
            estadosCuenta: buildOptions(rows, (r) => r.estadoCuenta, {
                labelFormatter: (k) => formatAccountStatus(k as AccountStatus),
            }),
        };
    }, [rows, filters.pais, filters.facultad]);

    // Filtrado y ordenamiento por grupo (si está activo)
    const filteredRows = useMemo(() => {
        const query = filters.search.trim().toLowerCase();
        const cleanQuery = query.replace(/[-\s.]/g, "");

        const matches = rows.filter((r) => {
            if (query) {
                const nameMatch = r.nombreCompleto.toLowerCase().includes(query);
                const emailMatch = r.correoInstitucional.toLowerCase().includes(query);
                const cedulaLower = r.cedula.toLowerCase();
                const cedulaMatch =
                    cedulaLower.includes(query) ||
                    (cleanQuery.length >= 3 &&
                        cedulaLower.replace(/[-\s.]/g, "").includes(cleanQuery));
                const uniMatch = (r.institucionDestino || "").toLowerCase().includes(query);
                const countryMatch = (r.paisDestino || "").toLowerCase().includes(query);
                const programMatch = (r.programaDoctoral || "").toLowerCase().includes(query);

                if (
                    !nameMatch &&
                    !emailMatch &&
                    !cedulaMatch &&
                    !uniMatch &&
                    !countryMatch &&
                    !programMatch
                ) {
                    return false;
                }
            }

            if (filters.pais !== "all" && normalizeValue(r.paisDestino) !== filters.pais) {
                return false;
            }
            if (
                filters.universidad !== "all" &&
                normalizeValue(r.institucionDestino) !== filters.universidad
            ) {
                return false;
            }
            if (filters.facultad !== "all" && normalizeValue(r.facultad) !== filters.facultad) {
                return false;
            }
            if (filters.carrera !== "all" && normalizeValue(r.carrera) !== filters.carrera) {
                return false;
            }
            if (
                filters.estadoExpediente !== "all" &&
                normalizeValue(r.estadoExpediente) !== filters.estadoExpediente
            ) {
                return false;
            }
            if (
                filters.financiamiento !== "all" &&
                normalizeValue(r.tipoFinanciamiento) !== filters.financiamiento
            ) {
                return false;
            }
            if (
                filters.devengamiento !== "all" &&
                normalizeValue(r.estadoDevengamiento) !== filters.devengamiento
            ) {
                return false;
            }
            if (filters.estadoCuenta !== "all" && r.estadoCuenta !== filters.estadoCuenta) {
                return false;
            }

            return true;
        });

        if (groupBy === "none") return matches;

        return [...matches].sort((a, b) => {
            const gA = getGroupValue(a, groupBy);
            const gB = getGroupValue(b, groupBy);
            const isEmptyA = gA.startsWith("Sin ");
            const isEmptyB = gB.startsWith("Sin ");
            if (isEmptyA && !isEmptyB) return 1;
            if (!isEmptyA && isEmptyB) return -1;
            const groupCmp = gA.localeCompare(gB, "es", { sensitivity: "base" });
            if (groupCmp !== 0) return groupCmp;
            return a.apellidos.localeCompare(b.apellidos, "es", { sensitivity: "base" });
        });
    }, [rows, filters, groupBy]);

    // Conteo por grupo (útil para badges en encabezados de grupo y resúmenes)
    const groupCounts = useMemo(() => {
        const map = new Map<string, number>();
        if (groupBy === "none") return map;
        filteredRows.forEach((row) => {
            const key = getGroupValue(row, groupBy);
            map.set(key, (map.get(key) || 0) + 1);
        });
        return map;
    }, [filteredRows, groupBy]);

    // KPIs dinámicos sobre el conjunto filtrado
    const stats: ReportStats = useMemo(() => {
        const paises = new Set<string>();
        const universidades = new Set<string>();
        const facultades = new Set<string>();
        let alertasLegalesCount = 0;

        filteredRows.forEach((r) => {
            if (r.paisDestino?.trim()) paises.add(r.paisDestino.trim());
            if (r.institucionDestino?.trim()) universidades.add(r.institucionDestino.trim());
            if (r.facultad?.trim()) facultades.add(r.facultad.trim());
            if (r.tieneAlertaLegal) alertasLegalesCount += 1;
        });

        return {
            total: filteredRows.length,
            totalGeneral: rows.length,
            paisesCount: paises.size,
            universidadesCount: universidades.size,
            facultadesCount: facultades.size,
            alertasLegalesCount,
        };
    }, [filteredRows, rows.length]);

    // Chips descriptivos de filtros activos (para UI y encabezados de exportación)
    const activeFilterChips: ActiveFilterChip[] = useMemo(() => {
        const chips: ActiveFilterChip[] = [];

        const pushIfActive = (
            key: keyof ReportFilters,
            label: string,
            optionsList?: FilterOption[]
        ) => {
            const val = filters[key];
            if (key === "search") {
                if (val.trim()) {
                    chips.push({ key, label, valueLabel: `"${val.trim()}"` });
                }
                return;
            }
            if (val !== "all") {
                const found = optionsList?.find((o) => o.key === val);
                chips.push({ key, label, valueLabel: found?.label || val });
            }
        };

        pushIfActive("search", "Búsqueda");
        pushIfActive("pais", "País", filterOptions.paises);
        pushIfActive("universidad", "Universidad", filterOptions.universidades);
        pushIfActive("facultad", "Facultad", filterOptions.facultades);
        pushIfActive("carrera", "Carrera", filterOptions.carreras);
        pushIfActive("estadoExpediente", "Expediente", filterOptions.estadosExpediente);
        pushIfActive("financiamiento", "Financiamiento", filterOptions.financiamientos);
        pushIfActive("devengamiento", "Devengamiento", filterOptions.devengamientos);
        pushIfActive("estadoCuenta", "Cuenta", filterOptions.estadosCuenta);

        return chips;
    }, [filters, filterOptions]);

    const hasActiveFilters = activeFilterChips.length > 0 || groupBy !== "none";

    // Paginación controlada
    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const paginatedRows = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return filteredRows.slice(start, start + pageSize);
    }, [filteredRows, safePage, pageSize]);

    return {
        rows,
        filteredRows,
        paginatedRows,
        loading,
        error,
        generatedAt,
        refresh: fetchReport,
        filters,
        updateFilter,
        resetFilters,
        filterOptions,
        activeFilterChips,
        hasActiveFilters,
        groupBy,
        setGroupBy: handleGroupByChange,
        groupCounts,
        stats,
        currentPage: safePage,
        setCurrentPage,
        pageSize,
        setPageSize: handlePageSizeChange,
        totalPages,
    };
}
