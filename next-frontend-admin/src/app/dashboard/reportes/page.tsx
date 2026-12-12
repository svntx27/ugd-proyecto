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
    DOCTORANDOS_EXPORT_FORMATS,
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
                title:
                    format === "xlsx-padron"
                        ? "PADRÓN OFICIAL DE ESTUDIANTES DOCTORANDOS (VIGENTE) — UGD"
                        : "REPORTE DE ESTUDIANTES DOCTORANDOS — UGD",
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
            <div className="space-y-5 pb-10">
                {/* Cabecera limpia directamente sobre el fondo del dashboard */}
                <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-xl bg-gold-light border border-gold-border text-gold shrink-0">
                            <FileSpreadsheet className="w-5 h-5 text-gold" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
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
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-xl border border-border bg-card hover:bg-surface-hover text-foreground-soft text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                            title="Actualizar datos del padrón"
                        >
                            <RefreshCw
                                className={`w-3.5 h-3.5 text-primary shrink-0 ${loading ? "animate-spin" : ""}`}
                            />
                            <span>Actualizar</span>
                        </button>

                        <ReportExportDropdown
                            totalRecords={filteredRows.length}
                            disabled={loading}
                            exportingFormat={exportingFormat}
                            onExport={handleExport}
                            formats={DOCTORANDOS_EXPORT_FORMATS}
                        />
                    </div>
                </header>

                {/* Contenedor Único: Métricas + Filtros + Tabla + Paginación */}
                <div className="bg-card border border-border rounded-2xl">
                    <ReportStatsGrid stats={stats} hasActiveFilters={hasActiveFilters} />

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
            </div>
        </RoleGuard>
    );
}
