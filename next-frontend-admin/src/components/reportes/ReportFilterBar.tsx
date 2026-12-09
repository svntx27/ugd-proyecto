"use client";

import React, { useState } from "react";
import {
    Search,
    Globe2,
    Building2,
    BookOpen,
    GraduationCap,
    Briefcase,
    Layers,
    SlidersHorizontal,
    X,
    RotateCcw,
    FileCheck2,
    UserCheck,
    Wallet,
} from "lucide-react";
import {
    FilterSelectDropdown,
    type FilterOption,
} from "@/components/common/FilterSelectDropdown";
import type {
    ReportFilters,
    ReportGroupBy,
    ActiveFilterChip,
} from "@/hooks/useDoctorandosReport";

export interface ReportFilterOptionsMap {
    paises: FilterOption[];
    universidades: FilterOption[];
    facultades: FilterOption[];
    carreras: FilterOption[];
    estadosExpediente: FilterOption[];
    financiamientos: FilterOption[];
    devengamientos: FilterOption[];
    estadosCuenta: FilterOption[];
}

export interface ReportFilterBarProps {
    filters: ReportFilters;
    onFilterChange: <K extends keyof ReportFilters>(
        key: K,
        value: ReportFilters[K]
    ) => void;
    onResetFilters: () => void;
    filterOptions: ReportFilterOptionsMap;
    activeFilterChips: ActiveFilterChip[];
    hasActiveFilters: boolean;
    groupBy: ReportGroupBy;
    onGroupByChange: (group: ReportGroupBy) => void;
    totalCount: number;
}

const GROUP_BY_OPTIONS: FilterOption[] = [
    { key: "pais", label: "País Destino" },
    { key: "universidad", label: "Universidad Destino" },
    { key: "facultad", label: "Facultad UCE" },
];

function getSelectedLabel(
    selectedKey: string,
    options: FilterOption[],
    defaultLabel: string
): { label: string; count?: number } {
    if (selectedKey === "all") {
        return { label: defaultLabel };
    }
    const found = options.find((o) => o.key === selectedKey);
    return found ? { label: found.label, count: found.count } : { label: defaultLabel };
}

export function ReportFilterBar({
    filters,
    onFilterChange,
    onResetFilters,
    filterOptions,
    activeFilterChips,
    hasActiveFilters,
    groupBy,
    onGroupByChange,
    totalCount,
}: ReportFilterBarProps) {
    const [showAdvanced, setShowAdvanced] = useState(false);

    const advancedActiveCount = [
        filters.carrera !== "all",
        filters.financiamiento !== "all",
        filters.devengamiento !== "all",
        filters.estadoCuenta !== "all",
    ].filter(Boolean).length;

    const paisMeta = getSelectedLabel(filters.pais, filterOptions.paises, "Todos los Países");
    const uniMeta = getSelectedLabel(
        filters.universidad,
        filterOptions.universidades,
        "Todas las Universidades"
    );
    const facMeta = getSelectedLabel(
        filters.facultad,
        filterOptions.facultades,
        "Todas las Facultades"
    );
    const expMeta = getSelectedLabel(
        filters.estadoExpediente,
        filterOptions.estadosExpediente,
        "Todos los Expedientes"
    );
    const carreraMeta = getSelectedLabel(
        filters.carrera,
        filterOptions.carreras,
        "Todas las Carreras"
    );
    const finMeta = getSelectedLabel(
        filters.financiamiento,
        filterOptions.financiamientos,
        "Todo Financiamiento"
    );
    const devMeta = getSelectedLabel(
        filters.devengamiento,
        filterOptions.devengamientos,
        "Todo Devengamiento"
    );
    const cuentaMeta = getSelectedLabel(
        filters.estadoCuenta,
        filterOptions.estadosCuenta,
        "Todas las Cuentas"
    );

    const groupByLabel =
        groupBy === "none"
            ? "Sin agrupar"
            : GROUP_BY_OPTIONS.find((g) => g.key === groupBy)?.label || "Sin agrupar";

    return (
        <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-2xs">
            {/* Fila 1: Buscador + Agrupación + Botón de filtros avanzados */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-muted-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Buscar por nombre, cédula, correo, país, universidad o programa..."
                        value={filters.search}
                        onChange={(e) => onFilterChange("search", e.target.value)}
                        className="w-full pl-10 pr-9 py-2 bg-surface-subtle border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder-muted-subtle focus:outline-none focus:border-primary focus:bg-white transition-all font-medium"
                    />
                    {filters.search && (
                        <button
                            type="button"
                            onClick={() => onFilterChange("search", "")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
                            aria-label="Limpiar búsqueda"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <FilterSelectDropdown
                        title="Agrupar resultados por"
                        icon={Layers}
                        selectedKey={groupBy === "none" ? "all" : groupBy}
                        onSelect={(key) =>
                            onGroupByChange(key === "all" ? "none" : (key as ReportGroupBy))
                        }
                        allOptionLabel="Sin agrupar"
                        options={GROUP_BY_OPTIONS}
                        selectedLabel={`Agrupar: ${groupByLabel}`}
                        className="w-full sm:w-52"
                        menuWidthClassName="w-full sm:w-64"
                    />

                    <button
                        type="button"
                        onClick={() => setShowAdvanced((prev) => !prev)}
                        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer shrink-0 ${
                            showAdvanced || advancedActiveCount > 0
                                ? "bg-accent border-border-strong text-accent-foreground font-semibold"
                                : "bg-surface-subtle border-border text-foreground-soft hover:bg-white"
                        }`}
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>Más filtros</span>
                        {advancedActiveCount > 0 && (
                            <span className="text-[11px] font-bold bg-primary text-primary-foreground px-1.5 py-0.2 rounded-md">
                                {advancedActiveCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Fila 2: Filtros Principales (País, Universidad, Facultad, Expediente) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                <FilterSelectDropdown
                    title="Filtrar por País Destino"
                    icon={Globe2}
                    selectedKey={filters.pais}
                    onSelect={(val) => onFilterChange("pais", val)}
                    allOptionLabel="Todos los Países"
                    allOptionCount={totalCount}
                    options={filterOptions.paises}
                    selectedLabel={paisMeta.label}
                    selectedCount={paisMeta.count}
                    className="w-full"
                    menuWidthClassName="w-full sm:w-72"
                />

                <FilterSelectDropdown
                    title="Filtrar por Universidad Destino"
                    icon={Building2}
                    selectedKey={filters.universidad}
                    onSelect={(val) => onFilterChange("universidad", val)}
                    allOptionLabel="Todas las Universidades"
                    options={filterOptions.universidades}
                    selectedLabel={uniMeta.label}
                    selectedCount={uniMeta.count}
                    className="w-full"
                    menuWidthClassName="w-full sm:w-80"
                />

                <FilterSelectDropdown
                    title="Filtrar por Facultad UCE"
                    icon={BookOpen}
                    selectedKey={filters.facultad}
                    onSelect={(val) => onFilterChange("facultad", val)}
                    allOptionLabel="Todas las Facultades"
                    options={filterOptions.facultades}
                    selectedLabel={facMeta.label}
                    selectedCount={facMeta.count}
                    className="w-full"
                    menuWidthClassName="w-full sm:w-80"
                />

                <FilterSelectDropdown
                    title="Filtrar por Estado de Expediente"
                    icon={GraduationCap}
                    selectedKey={filters.estadoExpediente}
                    onSelect={(val) => onFilterChange("estadoExpediente", val)}
                    allOptionLabel="Todos los Expedientes"
                    options={filterOptions.estadosExpediente}
                    selectedLabel={expMeta.label}
                    selectedCount={expMeta.count}
                    className="w-full"
                    menuWidthClassName="w-full sm:w-72"
                />
            </div>

            {/* Fila 3 (Colapsable): Filtros Secundarios */}
            {showAdvanced && (
                <div className="pt-2.5 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 animate-in fade-in duration-150">
                    <FilterSelectDropdown
                        title="Filtrar por Carrera"
                        icon={Briefcase}
                        selectedKey={filters.carrera}
                        onSelect={(val) => onFilterChange("carrera", val)}
                        allOptionLabel="Todas las Carreras"
                        options={filterOptions.carreras}
                        selectedLabel={carreraMeta.label}
                        selectedCount={carreraMeta.count}
                        className="w-full"
                        menuWidthClassName="w-full sm:w-80"
                    />

                    <FilterSelectDropdown
                        title="Filtrar por Financiamiento"
                        icon={Wallet}
                        selectedKey={filters.financiamiento}
                        onSelect={(val) => onFilterChange("financiamiento", val)}
                        allOptionLabel="Todo Financiamiento"
                        options={filterOptions.financiamientos}
                        selectedLabel={finMeta.label}
                        selectedCount={finMeta.count}
                        className="w-full"
                        menuWidthClassName="w-full sm:w-72"
                    />

                    <FilterSelectDropdown
                        title="Filtrar por Devengamiento"
                        icon={FileCheck2}
                        selectedKey={filters.devengamiento}
                        onSelect={(val) => onFilterChange("devengamiento", val)}
                        allOptionLabel="Todo Devengamiento"
                        options={filterOptions.devengamientos}
                        selectedLabel={devMeta.label}
                        selectedCount={devMeta.count}
                        className="w-full"
                        menuWidthClassName="w-full sm:w-72"
                    />

                    <FilterSelectDropdown
                        title="Filtrar por Estado de Cuenta"
                        icon={UserCheck}
                        selectedKey={filters.estadoCuenta}
                        onSelect={(val) => onFilterChange("estadoCuenta", val)}
                        allOptionLabel="Todas las Cuentas"
                        options={filterOptions.estadosCuenta}
                        selectedLabel={cuentaMeta.label}
                        selectedCount={cuentaMeta.count}
                        className="w-full"
                        menuWidthClassName="w-full sm:w-64"
                    />
                </div>
            )}

            {/* Chips de filtros activos + botón restablecer */}
            {hasActiveFilters && (
                <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {activeFilterChips.map((chip) => (
                            <span
                                key={chip.key}
                                className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-accent text-accent-foreground border border-border-strong px-2.5 py-1 rounded-full"
                            >
                                <span className="text-muted-foreground">{chip.label}:</span>
                                <span className="font-semibold max-w-[180px] truncate">
                                    {chip.valueLabel}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onFilterChange(
                                            chip.key,
                                            chip.key === "search" ? "" : "all"
                                        )
                                    }
                                    className="p-0.5 rounded-full hover:bg-primary/15 transition-colors cursor-pointer"
                                    aria-label={`Quitar filtro ${chip.label}`}
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}

                        {groupBy !== "none" && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-surface-subtle text-foreground border border-border px-2.5 py-1 rounded-full">
                                <Layers className="w-3 h-3 text-primary" />
                                <span>Agrupado por {groupByLabel}</span>
                                <button
                                    type="button"
                                    onClick={() => onGroupByChange("none")}
                                    className="p-0.5 rounded-full hover:bg-surface-hover transition-colors cursor-pointer"
                                    aria-label="Quitar agrupación"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={onResetFilters}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer shrink-0"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Limpiar filtros</span>
                    </button>
                </div>
            )}
        </div>
    );
}
