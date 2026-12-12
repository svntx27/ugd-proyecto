"use client";

import React from "react";
import {
    Search,
    X,
    SlidersHorizontal,
    Calendar,
    Clock,
    History,
    Tag,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { CustomSelect } from "@/components/ui/custom-select";

export type DatePreset = "all" | "today" | "upcoming" | "week" | "month" | "custom";
export type SortOrder = "date_desc" | "date_asc" | "id_desc" | "id_asc";

export interface OptionItem {
    value: string;
    label: string;
    sublabel?: string;
    dotClass?: string;
}

export interface CitasFilterHeaderProps {
    search: string;
    onSearchChange: (val: string) => void;
    selectedRepId: string;
    onRepChange: (val: string) => void;
    repOptions: OptionItem[];
    selectedStatus: string;
    onStatusChange: (val: string) => void;
    statusOptions: OptionItem[];
    selectedCategory: string;
    onCategoryChange: (val: string) => void;
    categoryOptions: OptionItem[];
    showAdvancedFilters: boolean;
    onToggleAdvancedFilters: () => void;
    datePreset: DatePreset;
    onApplyDatePreset: (preset: DatePreset) => void;
    dateFrom: string;
    onDateFromChange: (val: string) => void;
    dateTo: string;
    onDateToChange: (val: string) => void;
    selectedTimeFilter: string;
    onTimeFilterChange: (val: string) => void;
    timeFilterOptions: OptionItem[];
    sortOrder: SortOrder;
    onSortOrderChange: (val: SortOrder) => void;
    sortOptions: OptionItem[];
    activeFiltersCount: number;
    onClearAllFilters: () => void;
}

export function CitasFilterHeader({
    search,
    onSearchChange,
    selectedRepId,
    onRepChange,
    repOptions,
    selectedStatus,
    onStatusChange,
    statusOptions,
    selectedCategory,
    onCategoryChange,
    categoryOptions,
    showAdvancedFilters,
    onToggleAdvancedFilters,
    datePreset,
    onApplyDatePreset,
    dateFrom,
    onDateFromChange,
    dateTo,
    onDateToChange,
    selectedTimeFilter,
    onTimeFilterChange,
    timeFilterOptions,
    sortOrder,
    onSortOrderChange,
    sortOptions,
    activeFiltersCount,
    onClearAllFilters,
}: CitasFilterHeaderProps) {
    const activeSecondaryChips = React.useMemo(() => {
        const chips: { key: string; label: string; onRemove: () => void }[] = [];

        if (selectedStatus !== "all") {
            const st = statusOptions.find((s) => s.value === selectedStatus);
            chips.push({
                key: "status",
                label: `Estado: ${st?.label || selectedStatus}`,
                onRemove: () => onStatusChange("all"),
            });
        }
        if (datePreset !== "all" || dateFrom || dateTo) {
            const presetLabels: Record<DatePreset, string> = {
                all: "Todas las fechas",
                today: "Hoy",
                upcoming: "Próximas",
                week: "Esta semana",
                month: "Este mes",
                custom: `${dateFrom || "Inicio"} a ${dateTo || "Actualidad"}`,
            };
            chips.push({
                key: "date",
                label: `Periodo: ${presetLabels[datePreset]}`,
                onRemove: () => onApplyDatePreset("all"),
            });
        }
        if (selectedTimeFilter !== "all") {
            const tf = timeFilterOptions.find((t) => t.value === selectedTimeFilter);
            chips.push({
                key: "time",
                label: `Horario: ${tf?.label || selectedTimeFilter}`,
                onRemove: () => onTimeFilterChange("all"),
            });
        }
        if (sortOrder !== "date_desc") {
            const so = sortOptions.find((s) => s.value === sortOrder);
            chips.push({
                key: "sort",
                label: `Orden: ${so?.label || sortOrder}`,
                onRemove: () => onSortOrderChange("date_desc"),
            });
        }

        return chips;
    }, [
        selectedStatus,
        statusOptions,
        onStatusChange,
        datePreset,
        dateFrom,
        dateTo,
        onApplyDatePreset,
        selectedTimeFilter,
        timeFilterOptions,
        onTimeFilterChange,
        sortOrder,
        sortOptions,
        onSortOrderChange,
    ]);

    return (
        <div className="px-4 py-3 border-b border-border bg-card space-y-2.5">
            {/* Fila 1 compacta: Buscador + Representante + Categoría + Filtros Avanzados */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                <div className="relative md:col-span-5">
                    <Search className="w-3.5 h-3.5 text-muted-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                        placeholder="Buscar por #ID, trámite, doctorando, correo o representante..."
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-9 pr-8 h-9 text-xs bg-surface-subtle/60 focus:bg-card rounded-xl border-border"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-subtle hover:text-foreground p-0.5 rounded-md cursor-pointer"
                            title="Borrar búsqueda"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="md:col-span-3">
                    <CustomSelect
                        value={selectedRepId}
                        onChange={onRepChange}
                        options={repOptions}
                        placeholder="Todos los Representantes"
                        size="sm"
                        triggerClassName="h-9"
                    />
                </div>

                <div className="md:col-span-3">
                    <CustomSelect
                        value={selectedCategory}
                        onChange={onCategoryChange}
                        options={categoryOptions}
                        icon={<Tag className="w-3.5 h-3.5 text-primary" />}
                        placeholder="Todas las Categorías"
                        size="sm"
                        triggerClassName="h-9"
                    />
                </div>

                <div className="md:col-span-1 flex justify-end">
                    <button
                        type="button"
                        onClick={onToggleAdvancedFilters}
                        className={`relative w-full md:w-auto h-9 px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            showAdvancedFilters || activeSecondaryChips.length > 0
                                ? "bg-accent border-border-strong text-accent-foreground"
                                : "bg-card border-border text-foreground-muted hover:bg-surface-hover"
                        }`}
                        title="Filtros avanzados (fechas, horario y orden)"
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span className="md:hidden">Filtros avanzados</span>
                        {activeFiltersCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold bg-primary text-white">
                                {activeFiltersCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Chips discretos cuando hay filtros activos */}
            {activeFiltersCount > 0 && !showAdvancedFilters && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {activeSecondaryChips.map((chip) => (
                            <span
                                key={chip.key}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-surface-subtle text-foreground-soft border border-border"
                            >
                                <span>{chip.label}</span>
                                <button
                                    type="button"
                                    onClick={chip.onRemove}
                                    className="text-muted-subtle hover:text-foreground cursor-pointer"
                                    title="Quitar filtro"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={onClearAllFilters}
                        className="text-[11px] font-semibold text-destructive hover:text-destructive-text inline-flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-destructive-bg transition-colors cursor-pointer"
                    >
                        <X className="w-3 h-3" />
                        Limpiar filtros ({activeFiltersCount})
                    </button>
                </div>
            )}

            {/* Panel desplegable de Filtros Avanzados (colapsado por defecto) */}
            {showAdvancedFilters && (
                <div className="pt-3 border-t border-border-subtle space-y-3">
                    {/* Presets rápidos de fecha */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                                Periodo:
                            </span>
                            {(
                                [
                                    { key: "all", label: "Todas las fechas" },
                                    { key: "today", label: "Hoy" },
                                    { key: "upcoming", label: "Próximas" },
                                    { key: "week", label: "Esta semana" },
                                    { key: "month", label: "Este mes" },
                                ] as { key: DatePreset; label: string }[]
                            ).map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => onApplyDatePreset(item.key)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                        datePreset === item.key
                                            ? "bg-primary text-white font-semibold"
                                            : "bg-surface-subtle text-foreground-muted hover:bg-surface-hover hover:text-foreground"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        {activeFiltersCount > 0 && (
                            <button
                                type="button"
                                onClick={onClearAllFilters}
                                className="text-xs font-semibold text-destructive hover:text-destructive-text flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-destructive-bg transition-colors cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                                Limpiar filtros ({activeFiltersCount})
                            </button>
                        )}
                    </div>

                    {/* Controles específicos de Rango de Fecha, Horario y Ordenamiento */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <Calendar className="w-3 h-3 text-primary" />
                                Fecha Desde
                            </label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => onDateFromChange(e.target.value)}
                                className="w-full h-9 bg-card border border-border focus:border-primary focus:ring-2 focus:ring-accent px-3 rounded-xl text-foreground text-xs font-medium outline-none transition-all"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <Calendar className="w-3 h-3 text-primary" />
                                Fecha Hasta
                            </label>
                            <input
                                type="date"
                                value={dateTo}
                                min={dateFrom || undefined}
                                onChange={(e) => onDateToChange(e.target.value)}
                                className="w-full h-9 bg-card border border-border focus:border-primary focus:ring-2 focus:ring-accent px-3 rounded-xl text-foreground text-xs font-medium outline-none transition-all"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <Clock className="w-3 h-3 text-primary" />
                                Horario / Jornada
                            </label>
                            <CustomSelect
                                value={selectedTimeFilter}
                                onChange={onTimeFilterChange}
                                options={timeFilterOptions}
                                placeholder="Todos los Horarios"
                                size="sm"
                                triggerClassName="h-9"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <History className="w-3 h-3 text-primary" />
                                Ordenar Resultados
                            </label>
                            <CustomSelect
                                value={sortOrder}
                                onChange={(val) => onSortOrderChange(val as SortOrder)}
                                options={sortOptions}
                                placeholder="Ordenar por..."
                                size="sm"
                                triggerClassName="h-9"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
