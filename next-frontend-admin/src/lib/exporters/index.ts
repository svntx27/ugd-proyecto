import type { DoctorandoReportRow } from "@/services/report.service";
import type { ReportExportMetadata } from "./report-columns";
import { exportDoctorandosToCsv } from "./export-csv";
import { exportDoctorandosToXlsx } from "./export-xls";
import { exportDoctorandosToPadronXlsx } from "./export-padron-xlsx";
import { exportDoctorandosToPdf } from "./export-pdf";

export type ExportFormatId = "xlsx" | "xlsx-padron" | "csv" | "pdf";

export interface ExportFormatOption {
    id: ExportFormatId;
    label: string;
    extension: string;
    description: string;
    badge: string;
}

/**
 * Formatos base reutilizados por módulos generales (ej. Historial de Citas).
 */
export const REPORT_EXPORT_FORMATS: ExportFormatOption[] = [
    {
        id: "xlsx",
        label: "Libro de Excel",
        extension: ".xlsx",
        description: "Hoja estilizada con formato institucional UCE, autofiltro y encabezados fijos",
        badge: "XLSX",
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

/**
 * Formatos disponibles en el módulo de Reportes de Doctorandos:
 * incluye tanto el Excel Ejecutivo (15 columnas) como el Padrón Oficial UGD (hoja VIGENTE).
 */
export const DOCTORANDOS_EXPORT_FORMATS: ExportFormatOption[] = [
    {
        id: "xlsx",
        label: "Excel Ejecutivo",
        extension: ".xlsx",
        description: "15 columnas esenciales con diseño institucional UCE, autofiltro y paneles fijos",
        badge: "XLSX",
    },
    {
        id: "xlsx-padron",
        label: "Excel Padrón Oficial UGD",
        extension: ".xlsx",
        description: "Formato completo espejo de la hoja VIGENTE (datos, tesis, convenio, adendas I–V y devengamiento)",
        badge: "VIGENTE",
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
        case "xlsx":
            return exportDoctorandosToXlsx(rows, meta);
        case "xlsx-padron":
            return exportDoctorandosToPadronXlsx(rows, meta);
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
export { PADRON_OFICIAL_COLUMNS, exportDoctorandosToPadronXlsx } from "./export-padron-xlsx";
export {
    APPOINTMENTS_EXPORT_COLUMNS,
    exportAppointmentsReport,
} from "./appointments-report";
