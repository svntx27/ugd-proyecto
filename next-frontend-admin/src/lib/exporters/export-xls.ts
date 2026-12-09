import type { DoctorandoReportRow } from "@/services/report.service";
import { exportRowsToXls } from "./core/generic-xls";
import { REPORT_EXPORT_COLUMNS, type ReportExportMetadata } from "./report-columns";

export async function exportDoctorandosToXls(
    rows: DoctorandoReportRow[],
    meta?: ReportExportMetadata
): Promise<string> {
    return exportRowsToXls(rows, REPORT_EXPORT_COLUMNS, {
        filePrefix: "reporte-doctorandos-ugd",
        sheetName: "Doctorandos UGD",
        defaultTitle: "REPORTE CONSOLIDADO DE ESTUDIANTES DOCTORANDOS — UGD",
        emptyFilterLabel: "Sin filtros adicionales (Padrón completo)",
        meta,
    });
}
