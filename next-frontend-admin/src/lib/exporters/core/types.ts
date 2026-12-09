import type { ResolvedPdfSigner } from "@/lib/pdf-signer.helper";

export interface ExportColumn<T> {
    key: string;
    header: string;
    /** Ancho aproximado en caracteres para Excel (.xls) */
    xlsWidth: number;
    /** Si se incluye en el PDF horizontal (por defecto true) */
    includeInPdf?: boolean;
    /** Ancho fijo opcional en mm para la columna en PDF */
    pdfWidth?: number;
    /** Alineación opcional en PDF */
    pdfHalign?: "left" | "center" | "right";
    getValue: (row: T, index: number) => string;
}

export interface ExportMetadata {
    title?: string;
    filtersSummary?: string[];
    groupByLabel?: string | null;
    generatedBy?: string | null;
    signer?: ResolvedPdfSigner | null;
}

export function formatExportDateStamp(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function formatDisplayDateTime(date: Date = new Date()): string {
    return new Intl.DateTimeFormat("es-EC", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

export function buildExportFileName(filePrefix: string, extension: string): string {
    return `${filePrefix}-${formatExportDateStamp()}.${extension}`;
}
