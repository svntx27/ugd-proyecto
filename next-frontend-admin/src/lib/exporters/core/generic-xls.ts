import {
    type ExportColumn,
    type ExportMetadata,
    buildExportFileName,
    formatDisplayDateTime,
} from "./types";

export interface GenericXlsOptions {
    filePrefix: string;
    sheetName: string;
    defaultTitle: string;
    emptyFilterLabel?: string;
    meta?: ExportMetadata;
}

/**
 * Exportador genérico a Libro de Excel 97-2003 (.xls, BIFF8) con encabezado
 * institucional UCE/UGD y carga dinámica de SheetJS.
 */
export async function exportRowsToXls<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    options: GenericXlsOptions
): Promise<string> {
    const XLSX = await import("xlsx");
    const { filePrefix, sheetName, defaultTitle, emptyFilterLabel, meta } = options;

    const title = meta?.title || defaultTitle;
    const filtersLine =
        meta?.filtersSummary && meta.filtersSummary.length > 0
            ? meta.filtersSummary.join(" | ")
            : emptyFilterLabel || "Sin filtros adicionales (Listado completo)";

    const metadataRows: string[][] = [
        ["UNIVERSIDAD CENTRAL DEL ECUADOR — UNIDAD DE GESTIÓN DE DOCTORADOS (UGD)"],
        [title],
        [`Fecha de emisión: ${formatDisplayDateTime()}`],
        [
            `Total de registros: ${rows.length}${
                meta?.groupByLabel ? ` | Agrupado por: ${meta.groupByLabel}` : ""
            }`,
        ],
        [`Filtros aplicados: ${filtersLine}`],
        ...(meta?.generatedBy ? [[`Emitido por: ${meta.generatedBy}`]] : []),
        [],
    ];

    const headerRow = columns.map((col) => col.header);
    const dataRows = rows.map((row, index) =>
        columns.map((col) => col.getValue(row, index))
    );

    const sheetData = [...metadataRows, headerRow, ...dataRows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

    worksheet["!cols"] = columns.map((col) => ({ wch: col.xlsWidth }));

    const lastColIdx = Math.max(0, columns.length - 1);
    worksheet["!merges"] = metadataRows
        .slice(0, metadataRows.length - 1)
        .map((_, rowIdx) => ({
            s: { r: rowIdx, c: 0 },
            e: { r: rowIdx, c: lastColIdx },
        }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

    const fileName = buildExportFileName(filePrefix, "xls");
    XLSX.writeFile(workbook, fileName, { bookType: "biff8" });

    return fileName;
}
