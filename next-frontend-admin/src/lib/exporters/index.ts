import type { DoctorandoReportRow } from "@/services/report.service";
import type { ReportExportMetadata } from "./report-columns";
import { exportDoctorandosToCsv } from "./export-csv";
import { exportDoctorandosToXls } from "./export-xls";
import { exportDoctorandosToPdf } from "./export-pdf";

export type ExportFormatId = "xls" | "csv" | "pdf";

export interface ExportFormatOption {
    id: ExportFormatId;
    label: string;
    extension: string;
    description: string;
    badge: string;
}

/**
 * Registro extensible de formatos de exportación disponibles para la lista desplegable.
 * Para añadir un formato futuro (ej. .xlsx), basta agregar su módulo y una entrada aquí.
 */
export const REPORT_EXPORT_FORMATS: ExportFormatOption[] = [
    {
        id: "xls",
        label: "Libro de Excel 97-2003",
        extension: ".xls",
        description: "Formato clásico compatible con versiones institucionales de Excel",
        badge: "XLS",
    },
    {
        id: "csv",
        label: "CSV (delimitado por comas)",
        extension: ".csv",
        description: "Archivo plano UTF-8 ideal para hojas de cálculo y sistemas externos",
        badge: "CSV",
    },
    {
        id: "pdf",
        label: "Documento PDF Oficial",
        extension: ".pdf",
        description: "Listado A4 horizontal con encabezado y pie de firma UGD",
        badge: "PDF",
    },
];

export async function exportDoctorandosReport(
    format: ExportFormatId,
    rows: DoctorandoReportRow[],
    meta?: ReportExportMetadata
): Promise<string> {
    switch (format) {
        case "xls":
            return exportDoctorandosToXls(rows, meta);
        case "csv":
            return exportDoctorandosToCsv(rows, meta);
        case "pdf":
            return exportDoctorandosToPdf(rows, meta);
        default: {
            const exhaustiveCheck: never = format;
            throw new Error(`Formato de exportación no soportado: ${exhaustiveCheck}`);
        }
    }
}

export type { ReportExportMetadata };
export { REPORT_EXPORT_COLUMNS } from "./report-columns";
export {
    APPOINTMENTS_EXPORT_COLUMNS,
    exportAppointmentsReport,
} from "./appointments-report";
