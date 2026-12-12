import type ExcelJS from "exceljs";
import {
    type ExportColumn,
    type ExportColumnGroup,
    type ExportMetadata,
    buildExportFileName,
    formatDisplayDateTime,
} from "./types";

export interface GenericXlsxOptions {
    filePrefix: string;
    sheetName: string;
    defaultTitle: string;
    emptyFilterLabel?: string;
    meta?: ExportMetadata;
    /** Bloques de encabezado opcionales para generar doble fila de cabeceras agrupadas */
    columnGroups?: ExportColumnGroup[];
    /** Número de columnas fijas a la izquierda al congelar paneles (por defecto 0) */
    freezeColumns?: number;
}

// Paleta institucional UCE / UGD
const UCE_NAVY = "FF172D4D";
const UCE_NAVY_SUBTLE = "FFEDF2F8";
const UCE_GOLD = "FFB89643";
const UCE_BORDER = "FFD8E0EA";
const UCE_ZEBRA = "FFF5F8FC";
const UCE_META_BG = "FFF8FAFC";
const UCE_TEXT_DARK = "FF1E293B";
const UCE_TEXT_MUTED = "FF475569";
const WHITE = "FFFFFFFF";

const THIN_GRAY_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: UCE_BORDER } },
    left: { style: "thin", color: { argb: UCE_BORDER } },
    bottom: { style: "thin", color: { argb: UCE_BORDER } },
    right: { style: "thin", color: { argb: UCE_BORDER } },
};

/**
 * Convierte una cadena ISO (YYYY-MM-DD...) o dd/mm/yyyy a una instancia Date
 * segura en hora local (mediodía) para evitar desfases por zona horaria en Excel.
 */
function parseDateForExcel(raw: string): Date | null {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === "—" || trimmed === "-") return null;

    // Formato YYYY-MM-DD o ISO completo
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        const year = Number(isoMatch[1]);
        const month = Number(isoMatch[2]);
        const day = Number(isoMatch[3]);
        if (year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            return new Date(year, month - 1, day, 12, 0, 0);
        }
    }

    // Formato dd/mm/yyyy
    const latamMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (latamMatch) {
        const day = Number(latamMatch[1]);
        const month = Number(latamMatch[2]);
        const year = Number(latamMatch[3]);
        if (year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            return new Date(year, month - 1, day, 12, 0, 0);
        }
    }

    return null;
}

/**
 * Formatea una fecha ISO a texto dd/mm/yyyy (útil para celdas o vistas auxiliares).
 */
export function formatIsoToDdMmYyyy(iso?: string | null): string {
    if (!iso) return "—";
    const parsed = parseDateForExcel(iso);
    if (!parsed) return iso;
    const dd = String(parsed.getDate()).padStart(2, "0");
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const yyyy = parsed.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

function triggerBrowserDownload(buffer: ArrayBuffer | Uint8Array, fileName: string): void {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exportador genérico a Libro de Excel moderno (.xlsx) con diseño institucional UCE/UGD
 * y carga dinámica de ExcelJS para no impactar el bundle inicial.
 */
export async function exportRowsToXlsx<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    options: GenericXlsxOptions
): Promise<string> {
    const excelModule = await import("exceljs");
    const ExcelLib =
        (excelModule as unknown as { default?: typeof ExcelJS }).default ??
        excelModule;

    const {
        filePrefix,
        sheetName,
        defaultTitle,
        emptyFilterLabel,
        meta,
        columnGroups,
        freezeColumns = 0,
    } = options;

    const totalCols = Math.max(1, columns.length);
    const title = meta?.title || defaultTitle;
    const filtersLine =
        meta?.filtersSummary && meta.filtersSummary.length > 0
            ? meta.filtersSummary.join(" | ")
            : emptyFilterLabel || "Sin filtros adicionales (Listado completo)";

    const workbook = new ExcelLib.Workbook();
    workbook.creator = "Unidad de Gestión de Doctorados (UGD) — UCE";
    workbook.created = new Date();
    workbook.modified = new Date();

    const safeSheetName = sheetName.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Reporte";
    const worksheet = workbook.addWorksheet(safeSheetName, {
        properties: { defaultRowHeight: 20 },
        pageSetup: {
            orientation: "landscape",
            paperSize: 9, // A4
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
            margins: {
                left: 0.35,
                right: 0.35,
                top: 0.45,
                bottom: 0.45,
                header: 0.25,
                footer: 0.25,
            },
        },
    });

    // Configurar anchos de columna
    worksheet.columns = columns.map((col) => ({
        key: col.key,
        width: Math.max(8, col.xlsWidth),
    }));

    // 1. Cabecera institucional UCE
    const institutionRow = worksheet.addRow([
        "UNIVERSIDAD CENTRAL DEL ECUADOR — UNIDAD DE GESTIÓN DE DOCTORADOS (UGD)",
    ]);
    worksheet.mergeCells(institutionRow.number, 1, institutionRow.number, totalCols);
    institutionRow.height = 28;
    const instCell = institutionRow.getCell(1);
    instCell.font = { name: "Calibri", size: 12, bold: true, color: { argb: WHITE } };
    instCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: UCE_NAVY } };
    instCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const titleRow = worksheet.addRow([title]);
    worksheet.mergeCells(titleRow.number, 1, titleRow.number, totalCols);
    titleRow.height = 24;
    const titleCell = titleRow.getCell(1);
    titleCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: UCE_NAVY } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: UCE_NAVY_SUBTLE } };
    titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    for (let c = 1; c <= totalCols; c++) {
        titleRow.getCell(c).border = {
            bottom: { style: "medium", color: { argb: UCE_GOLD } },
        };
    }

    // 2. Bloque de metadatos del reporte
    const metaLines: string[] = [
        `Fecha de emisión: ${formatDisplayDateTime()}`,
        `Total de registros: ${rows.length}${
            meta?.groupByLabel ? ` | Agrupado por: ${meta.groupByLabel}` : ""
        }`,
        `Filtros aplicados: ${filtersLine}`,
        ...(meta?.generatedBy ? [`Emitido por: ${meta.generatedBy}`] : []),
    ];

    for (const line of metaLines) {
        const mRow = worksheet.addRow([line]);
        worksheet.mergeCells(mRow.number, 1, mRow.number, totalCols);
        mRow.height = 18;
        const cell = mRow.getCell(1);
        cell.font = { name: "Calibri", size: 9.5, color: { argb: UCE_TEXT_MUTED } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: UCE_META_BG } };
        cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
        for (let c = 1; c <= totalCols; c++) {
            mRow.getCell(c).border = {
                bottom: { style: "hair", color: { argb: UCE_BORDER } },
            };
        }
    }

    // Fila separadora
    const spacerRow = worksheet.addRow([]);
    spacerRow.height = 8;

    // 3. Fila opcional de encabezados agrupados (doble cabecera)
    const groupMap = new Map<string, ExportColumnGroup>();
    if (columnGroups && columnGroups.length > 0) {
        for (const g of columnGroups) {
            groupMap.set(g.id, g);
        }

        const groupRowValues = columns.map((col) => {
            const grp = col.xlsGroup ? groupMap.get(col.xlsGroup) : undefined;
            return grp ? grp.label : "";
        });
        const groupRow = worksheet.addRow(groupRowValues);
        groupRow.height = 24;

        // Combinar celdas contiguas del mismo grupo
        let spanStart = 0;
        while (spanStart < columns.length) {
            const currentGroupId = columns[spanStart].xlsGroup;
            let spanEnd = spanStart;
            while (
                spanEnd + 1 < columns.length &&
                columns[spanEnd + 1].xlsGroup === currentGroupId
            ) {
                spanEnd++;
            }

            const grp = currentGroupId ? groupMap.get(currentGroupId) : undefined;
            const fillColor = grp?.headerFillArgb || UCE_NAVY;

            if (spanEnd > spanStart) {
                worksheet.mergeCells(
                    groupRow.number,
                    spanStart + 1,
                    groupRow.number,
                    spanEnd + 1
                );
            }

            for (let c = spanStart + 1; c <= spanEnd + 1; c++) {
                const cell = groupRow.getCell(c);
                cell.font = {
                    name: "Calibri",
                    size: 10,
                    bold: true,
                    color: { argb: WHITE },
                };
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: fillColor },
                };
                cell.alignment = {
                    vertical: "middle",
                    horizontal: "center",
                    wrapText: true,
                };
                cell.border = {
                    top: { style: "thin", color: { argb: UCE_BORDER } },
                    left: { style: "thin", color: { argb: WHITE } },
                    right: { style: "thin", color: { argb: WHITE } },
                    bottom: { style: "thin", color: { argb: WHITE } },
                };
            }

            spanStart = spanEnd + 1;
        }
    }

    // 4. Fila de encabezados de columna
    const headerRow = worksheet.addRow(columns.map((col) => col.header));
    headerRow.height = columnGroups && columnGroups.length > 0 ? 30 : 26;

    columns.forEach((col, colIdx) => {
        const cell = headerRow.getCell(colIdx + 1);
        const grp = col.xlsGroup ? groupMap.get(col.xlsGroup) : undefined;
        const fillColor = grp?.subHeaderFillArgb || UCE_NAVY;

        cell.font = {
            name: "Calibri",
            size: 10,
            bold: true,
            color: { argb: WHITE },
        };
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: fillColor },
        };
        cell.alignment = {
            vertical: "middle",
            horizontal: "center",
            wrapText: true,
        };
        cell.border = {
            top: { style: "thin", color: { argb: UCE_BORDER } },
            left: { style: "thin", color: { argb: UCE_BORDER } },
            right: { style: "thin", color: { argb: UCE_BORDER } },
            bottom: { style: "medium", color: { argb: UCE_GOLD } },
        };
    });

    // 5. Filas de datos con zebra-striping, tipos explícitos y ajuste de texto
    rows.forEach((row, rowIndex) => {
        const isStriped = rowIndex % 2 === 1;
        const rowFillColor = isStriped ? UCE_ZEBRA : WHITE;
        const excelRow = worksheet.addRow([]);

        let estimatedLines = 1;

        columns.forEach((col, colIdx) => {
            const rawValue = col.getValue(row, rowIndex);
            const cell = excelRow.getCell(colIdx + 1);
            const shouldWrap =
                col.xlsWrapText === true ||
                col.xlsWidth >= 26 ||
                rawValue.includes("\n") ||
                rawValue.length > col.xlsWidth;

            if (col.xlsFormat === "text") {
                cell.value = String(rawValue);
                cell.numFmt = "@";
            } else if (col.xlsFormat === "date") {
                const parsedDate = parseDateForExcel(rawValue);
                if (parsedDate) {
                    cell.value = parsedDate;
                    cell.numFmt = "dd/mm/yyyy";
                } else {
                    cell.value = rawValue || "—";
                }
            } else if (col.xlsFormat === "number") {
                const trimmed = rawValue.trim();
                const numeric = Number(trimmed);
                if (trimmed !== "" && trimmed !== "—" && !Number.isNaN(numeric)) {
                    cell.value = numeric;
                    cell.numFmt = Number.isInteger(numeric) ? "#,##0" : "#,##0.##";
                } else {
                    cell.value = rawValue || "—";
                }
            } else {
                cell.value = rawValue;
            }

            const defaultAlign =
                col.xlsAlign ??
                (col.xlsFormat === "date"
                    ? "center"
                    : col.xlsFormat === "number"
                      ? "right"
                      : "left");

            cell.font = {
                name: "Calibri",
                size: 10,
                color: { argb: UCE_TEXT_DARK },
            };
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: rowFillColor },
            };
            cell.alignment = {
                vertical: "middle",
                horizontal: defaultAlign,
                wrapText: shouldWrap,
            };
            cell.border = THIN_GRAY_BORDER;

            if (shouldWrap && typeof rawValue === "string" && rawValue.length > 0) {
                const widthChars = Math.max(10, col.xlsWidth - 2);
                const explicitLines = rawValue.split("\n").reduce((acc, part) => {
                    return acc + Math.max(1, Math.ceil(part.length / widthChars));
                }, 0);
                if (explicitLines > estimatedLines) {
                    estimatedLines = Math.min(explicitLines, 6);
                }
            }
        });

        excelRow.height = estimatedLines > 1 ? Math.max(22, estimatedLines * 15 + 6) : 21;
    });

    // 6. AutoFilter sobre el encabezado de tabla y paneles congelados
    worksheet.autoFilter = {
        from: { row: headerRow.number, column: 1 },
        to: { row: headerRow.number, column: totalCols },
    };

    worksheet.views = [
        {
            state: "frozen",
            xSplit: freezeColumns,
            ySplit: headerRow.number,
            showGridLines: true,
        },
    ];

    const fileName = buildExportFileName(filePrefix, "xlsx");
    const buffer = await workbook.xlsx.writeBuffer();
    triggerBrowserDownload(buffer as ArrayBuffer, fileName);

    return fileName;
}
