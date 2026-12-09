import type { DoctorandoReportRow } from "@/services/report.service";
import { exportRowsToPdf } from "./core/generic-pdf";
import { REPORT_EXPORT_COLUMNS, type ReportExportMetadata } from "./report-columns";

export async function exportDoctorandosToPdf(
    rows: DoctorandoReportRow[],
    meta?: ReportExportMetadata
): Promise<string> {
    return exportRowsToPdf(rows, REPORT_EXPORT_COLUMNS, {
        filePrefix: "reporte-doctorandos-ugd",
        defaultTitle: "REPORTE DE ESTUDIANTES DOCTORANDOS — UGD",
        emptyFilterLabel: "Sin filtros específicos (Padrón completo)",
        meta,
    });
}
