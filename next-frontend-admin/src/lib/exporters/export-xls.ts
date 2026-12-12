import type { DoctorandoReportRow } from "@/services/report.service";
import { exportRowsToXlsx } from "./core/generic-xlsx";
import { REPORT_EXPORT_COLUMNS, type ReportExportMetadata } from "./report-columns";

export async function exportDoctorandosToXlsx(
    rows: DoctorandoReportRow[],
    meta?: ReportExportMetadata
): Promise<string> {
    return exportRowsToXlsx(rows, REPORT_EXPORT_COLUMNS, {
        filePrefix: "reporte-ejecutivo-doctorandos-ugd",
        sheetName: "Reporte Ejecutivo UGD",
        defaultTitle: "REPORTE EJECUTIVO DE ESTUDIANTES DOCTORANDOS — UGD",
        emptyFilterLabel: "Sin filtros adicionales (Padrón completo)",
        meta,
        freezeColumns: 3,
    });
}

/** Alias de compatibilidad hacia atrás */
export const exportDoctorandosToXls = exportDoctorandosToXlsx;
