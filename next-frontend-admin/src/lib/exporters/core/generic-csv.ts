import { type ExportColumn, buildExportFileName } from "./types";

function escapeCsvCell(value: string): string {
    const normalized = value.replace(/\r?\n/g, " ").trim();
    if (/[",]/.test(normalized)) {
        return `"${normalized.replace(/"/g, '""')}"`;
    }
    return normalized;
}

/**
 * Exportador genérico a CSV (delimitado por comas) con BOM UTF-8
 * para preservar tildes y ñ en Excel Windows.
 */
export function exportRowsToCsv<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    filePrefix: string
): string {
    const headerLine = columns.map((col) => escapeCsvCell(col.header)).join(",");
    const dataLines = rows.map((row, index) =>
        columns.map((col) => escapeCsvCell(col.getValue(row, index))).join(",")
    );

    const csvContent = "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const fileName = buildExportFileName(filePrefix, "csv");

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return fileName;
}
