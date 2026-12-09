import type { DoctorandoReportRow } from "@/services/report.service";
import { exportRowsToCsv } from "./core/generic-csv";
import { REPORT_EXPORT_COLUMNS, type ReportExportMetadata } from "./report-columns";

export function exportDoctorandosToCsv(
    rows: DoctorandoReportRow[],
    _meta?: ReportExportMetadata
): string {
    return exportRowsToCsv(rows, REPORT_EXPORT_COLUMNS, "reporte-doctorandos-ugd");
}
