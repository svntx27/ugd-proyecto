import {
    type ExportColumn,
    type ExportMetadata,
    buildExportFileName,
    formatDisplayDateTime,
} from "./types";

const NAVY_PRIMARY: [number, number, number] = [23, 45, 77]; // #172D4D (identidad UCE/UGD)
const SLATE_MUTED: [number, number, number] = [90, 102, 118];
const SURFACE_SUBTLE: [number, number, number] = [242, 245, 248];
const BORDER_LIGHT: [number, number, number] = [218, 224, 232];
const UCE_LOGO_PATH = "/logo-uce.png";

export interface GenericPdfOptions {
    filePrefix: string;
    defaultTitle: string;
    emptyFilterLabel?: string;
    meta?: ExportMetadata;
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
    try {
        const response = await fetch(url);
        if (!response.ok) return null;
        const blob = await response.blob();
        return await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () =>
                resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

/**
 * Exportador genérico a PDF institucional A4 horizontal (landscape) con escudo UCE,
 * resumen de filtros aplicados, tabla paginada, numeración y bloque de firma oficial UGD.
 */
export async function exportRowsToPdf<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    options: GenericPdfOptions
): Promise<string> {
    const [{ jsPDF }, { default: autoTable }, logoDataUrl] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
        loadImageAsDataUrl(UCE_LOGO_PATH),
    ]);

    const { filePrefix, defaultTitle, emptyFilterLabel, meta } = options;

    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 12;

    // 1. Encabezado institucional con escudo UCE
    doc.setFillColor(...NAVY_PRIMARY);
    doc.rect(0, 0, pageWidth, 24, "F");

    let headerTextX = marginX;
    if (logoDataUrl) {
        const logoSize = 17;
        const logoY = 3.5;
        doc.setFillColor(255, 255, 255);
        doc.circle(marginX + logoSize / 2, logoY + logoSize / 2, logoSize / 2 + 0.5, "F");
        doc.addImage(logoDataUrl, "PNG", marginX, logoY, logoSize, logoSize);
        headerTextX = marginX + logoSize + 4.5;
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("UNIVERSIDAD CENTRAL DEL ECUADOR", headerTextX, 9.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
        "UNIDAD DE GESTIÓN DE DOCTORADOS (UGD) — DIRECCIÓN GENERAL DE POSGRADO",
        headerTextX,
        15
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(meta?.title || defaultTitle, headerTextX, 20.5);

    // Fecha y total en esquina derecha
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Emitido: ${formatDisplayDateTime()}`, pageWidth - marginX, 10, {
        align: "right",
    });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`Total registros: ${rows.length}`, pageWidth - marginX, 16, {
        align: "right",
    });

    // 2. Franja de filtros aplicados
    const filtersText =
        meta?.filtersSummary && meta.filtersSummary.length > 0
            ? meta.filtersSummary.join("  •  ")
            : emptyFilterLabel || "Sin filtros específicos (Listado completo)";
    const groupText = meta?.groupByLabel ? `  |  Agrupado por: ${meta.groupByLabel}` : "";
    const metaLine = `Filtros: ${filtersText}${groupText}`;

    doc.setFillColor(...SURFACE_SUBTLE);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.roundedRect(marginX, 28, pageWidth - marginX * 2, 11, 1.5, 1.5, "FD");

    doc.setTextColor(...NAVY_PRIMARY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    const wrappedMeta = doc.splitTextToSize(metaLine, pageWidth - marginX * 2 - 6);
    doc.text(wrappedMeta.slice(0, 2), marginX + 3, 32.5);

    if (meta?.generatedBy) {
        doc.setTextColor(...SLATE_MUTED);
        doc.setFontSize(7);
        doc.text(`Generado por: ${meta.generatedBy}`, pageWidth - marginX - 3, 37, {
            align: "right",
        });
    }

    // 3. Tabla principal
    const pdfColumns = columns.filter((c) => c.includeInPdf !== false);
    const head = [pdfColumns.map((c) => c.header)];
    const body = rows.map((row, index) =>
        pdfColumns.map((col) => col.getValue(row, index))
    );

    const columnStyles: Record<number, { cellWidth?: number; halign?: "left" | "center" | "right" }> = {};
    pdfColumns.forEach((col, idx) => {
        if (col.pdfWidth || col.pdfHalign) {
            columnStyles[idx] = {
                ...(col.pdfWidth ? { cellWidth: col.pdfWidth } : {}),
                ...(col.pdfHalign ? { halign: col.pdfHalign } : {}),
            };
        }
    });

    autoTable(doc, {
        startY: 43,
        head,
        body,
        margin: { left: marginX, right: marginX, bottom: 18 },
        theme: "grid",
        styles: {
            font: "helvetica",
            fontSize: 7.2,
            cellPadding: 2,
            textColor: [30, 41, 59],
            lineColor: BORDER_LIGHT,
            lineWidth: 0.15,
            overflow: "linebreak",
        },
        headStyles: {
            fillColor: NAVY_PRIMARY,
            textColor: [255, 255, 255],
            fontStyle: "bold",
            fontSize: 7.4,
            halign: "left",
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252],
        },
        columnStyles,
    });

    // 4. Bloque de firma oficial UGD (espacio vertical amplio para firma digital FirmaEC o manual)
    const finalY = (doc as any).lastAutoTable?.finalY || 50;
    const signatureSpaceAbove = 28; // ~2.8 cm libres sobre la línea para sello/firma digital o manual
    const signatureTextBelow = 18;
    let signerY = finalY + signatureSpaceAbove;

    if (signerY + signatureTextBelow > pageHeight - 15) {
        doc.addPage();
        signerY = 44;
    }

    const signerName = meta?.signer?.signerName;
    const signerTitle =
        meta?.signer?.signerTitle || "Director(a) de la Unidad de Gestión de Doctorados (UGD)";
    const signerDept = meta?.signer?.signerDepartment || "Dirección General de Posgrado";

    const centerX = pageWidth / 2;
    doc.setDrawColor(...NAVY_PRIMARY);
    doc.setLineWidth(0.35);
    doc.line(centerX - 44, signerY, centerX + 44, signerY);

    doc.setTextColor(...NAVY_PRIMARY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    if (signerName) {
        doc.text(signerName, centerX, signerY + 5, { align: "center" });
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(signerTitle, centerX, signerY + (signerName ? 9.5 : 5), {
        align: "center",
    });
    doc.text(signerDept, centerX, signerY + (signerName ? 13.5 : 9), {
        align: "center",
    });

    // 5. Pie de página numerado
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(...BORDER_LIGHT);
        doc.setLineWidth(0.2);
        doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(...SLATE_MUTED);
        doc.text(
            "Documento generado automáticamente desde el Portal Administrativo UGD — Universidad Central del Ecuador",
            marginX,
            pageHeight - 6.5
        );
        doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 6.5, {
            align: "right",
        });
    }

    const fileName = buildExportFileName(filePrefix, "pdf");
    doc.save(fileName);

    return fileName;
}
