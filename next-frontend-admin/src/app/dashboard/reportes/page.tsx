"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AuthService } from "@/services/auth.service";
import { SettingsService } from "@/services/settings.service";
import { AppointmentService } from "@/services/appointment.service";
import { resolvePdfSigner } from "@/lib/pdf-signer.helper";
import {
    exportDoctorandosReport,
    type ExportFormatId,
} from "@/lib/exporters";
import {
    useDoctorandosReport,
    type ReportGroupBy,
} from "@/hooks/useDoctorandosReport";
import { ReportStatsGrid } from "@/components/reportes/ReportStatsGrid";
import { ReportFilterBar } from "@/components/reportes/ReportFilterBar";
import { ReportExportDropdown } from "@/components/reportes/ReportExportDropdown";
import { ReportResultsTable } from "@/components/reportes/ReportResultsTable";

const ALLOWED_REPORT_ROLES = [
    "DESARROLLADOR",
    "DIRECTOR",
    "ANALISTA_PROCESOS",
    "ANALISTA_TECNICO",
];

const GROUP_LABELS: Record<ReportGroupBy, string | null> = {
    none: null,
    pais: "País Destino",
    universidad: "Universidad Destino",
    facultad: "Facultad UCE",
};

export default function ReportesPage() {
    const router = useRouter();
    const [exportingFormat, setExportingFormat] = useState<ExportFormatId | null>(null);

    const {
        rows,
        filteredRows,
        paginatedRows,
        loading,
        refresh,
        filters,
        updateFilter,
        resetFilters,
        filterOptions,
        activeFilterChips,
        hasActiveFilters,
        groupBy,
        setGroupBy,
        groupCounts,
        stats,
        currentPage,
        setCurrentPage,
        pageSize,
        setPageSize,
        totalPages,
    } = useDoctorandosReport();

    const filtersSummary = useMemo(
        () => activeFilterChips.map((chip) => `${chip.label}: ${chip.valueLabel}`),
        [activeFilterChips]
    );

    const handleExport = async (format: ExportFormatId) => {
        if (filteredRows.length === 0) {
            toast.warning("No hay registros filtrados para exportar");
            return;
        }

        setExportingFormat(format);
        try {
            const currentUser = AuthService.getCurrentUser();
            let signer = null;

            if (format === "pdf") {
                try {
                    const [settingsList, representatives] = await Promise.all([
                        SettingsService.getSettings(),
                        AppointmentService.listRepresentatives(),
                    ]);
                    const settingsMap = settingsList.reduce<Record<string, string>>(
                        (acc, item) => {
                            acc[item.key] = String(item.value ?? "");
                            return acc;
                        },
                        {}
                    );
                    signer = resolvePdfSigner(settingsMap, representatives);
                } catch {
                    // Fallback silencioso a firmante institucional por defecto
                }
            }

            const fileName = await exportDoctorandosReport(format, filteredRows, {
                title: "REPORTE DE ESTUDIANTES DOCTORANDOS — UGD",
                filtersSummary,
                groupByLabel: GROUP_LABELS[groupBy],
                generatedBy: currentUser?.full_name || null,
                signer,
            });

            toast.success(`Archivo generado: ${fileName}`);
        } catch (err: any) {
            console.error("Error al exportar reporte:", err);
            toast.error(err?.message || "No se pudo generar el archivo de exportación");
        } finally {
            setExportingFormat(null);
        }
    };

    return (
        <RoleGuard allowedRoles={ALLOWED_REPORT_ROLES}>
            <div className="space-y-4 sm:space-y-6 pb-8">
                {/* Encabezado de la sección + Lista desplegable de exportación */}
                <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-accent border border-border-strong text-accent-foreground shrink-0">
                            <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-lg sm:text-2xl font-bold text-foreground tracking-tight">
                                Reportes y Listados de Doctorandos
                            </h1>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                Filtra y agrupa el padrón doctoral por país, universidad o facultad y exporta listados oficiales en un clic.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            onClick={refresh}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-border bg-surface-subtle hover:bg-white text-foreground-soft text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                            title="Actualizar datos del padrón"
                        >
                            <RefreshCw
                                className={`w-4 h-4 shrink-0 ${loading ? "animate-spin" : ""}`}
                            />
                            <span>Actualizar</span>
                        </button>

                        <ReportExportDropdown
                            totalRecords={filteredRows.length}
                            disabled={loading}
                            exportingFormat={exportingFormat}
                            onExport={handleExport}
                        />
                    </div>
                </div>

                {/* Tarjetas KPI dinámicas */}
                <ReportStatsGrid stats={stats} hasActiveFilters={hasActiveFilters} />

                {/* Barra modular de filtros, búsqueda y agrupación */}
                <ReportFilterBar
                    filters={filters}
                    onFilterChange={updateFilter}
                    onResetFilters={resetFilters}
                    filterOptions={filterOptions}
                    activeFilterChips={activeFilterChips}
                    hasActiveFilters={hasActiveFilters}
                    groupBy={groupBy}
                    onGroupByChange={setGroupBy}
                    totalCount={rows.length}
                />

                {/* Tabla responsiva con paginación y encabezados de grupo */}
                <ReportResultsTable
                    loading={loading}
                    filteredRows={filteredRows}
                    paginatedRows={paginatedRows}
                    groupBy={groupBy}
                    groupCounts={groupCounts}
                    currentPage={currentPage}
                    pageSize={pageSize}
                    totalPages={totalPages}
                    hasActiveFilters={hasActiveFilters}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={setPageSize}
                    onResetFilters={resetFilters}
                    onOpenStudentProfile={(profileId) =>
                        router.push(`/dashboard/usuarios/${profileId}`)
                    }
                />
            </div>
        </RoleGuard>
    );
}
