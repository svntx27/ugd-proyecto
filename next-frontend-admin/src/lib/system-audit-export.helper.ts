import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type ExcelJS from "exceljs";
import type { SystemAuditSnapshot } from "@/services/settings.service";

function formatDateTime(iso: string): string {
    try {
        return new Date(iso).toLocaleString("es-EC", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        });
    } catch {
        return iso;
    }
}

function formatUptime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
}

function getFileDateStamp(iso?: string): string {
    const base = iso ? new Date(iso) : new Date();
    return base.toISOString().split("T")[0];
}

function escapeCsvCell(value: unknown): string {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function triggerDownload(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
}

const UCE_LOGO_PATH = "/logo-uce.png";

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

function formatDatabaseVersion(engine: string, rawVersion: string): string {
    const match = rawVersion.match(/PostgreSQL\s+[\d.]+/i);
    const cleanVersion = match ? match[0] : rawVersion.split(" on ")[0].trim();
    if (engine.toLowerCase().includes("neon") && !cleanVersion.toLowerCase().includes("neon")) {
        return `${cleanVersion} (Neon)`;
    }
    return cleanVersion || engine;
}

/**
 * Genera y descarga el Informe Técnico de Auditoría del Sistema en PDF.
 */
export async function exportSystemAuditPdf(snapshot: SystemAuditSnapshot): Promise<void> {
    const logoDataUrl = await loadImageAsDataUrl(UCE_LOGO_PATH);

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 14;
    const contentWidth = pageWidth - marginX * 2;
    const navy: [number, number, number] = [23, 45, 77]; // #172D4D identidad UCE/UGD
    const slate: [number, number, number] = [90, 102, 118];
    const lightBg: [number, number, number] = [245, 247, 250];
    const borderLight: [number, number, number] = [218, 224, 232];

    // Cabecera institucional con escudo UCE
    doc.setFillColor(...navy);
    doc.rect(0, 0, pageWidth, 30, "F");

    let headerTextX = marginX;
    if (logoDataUrl) {
        const logoSize = 19;
        const logoY = 5.5;
        doc.setFillColor(255, 255, 255);
        doc.circle(marginX + logoSize / 2, logoY + logoSize / 2, logoSize / 2 + 0.7, "F");
        doc.addImage(logoDataUrl, "PNG", marginX, logoY, logoSize, logoSize);
        headerTextX = marginX + logoSize + 5;
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("UNIVERSIDAD CENTRAL DEL ECUADOR", headerTextX, 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("UNIDAD DE GESTIÓN DE DOCTORADOS (UGD) — DIRECCIÓN GENERAL DE POSGRADO", headerTextX, 17);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("INFORME TÉCNICO DE AUDITORÍA DEL SISTEMA", headerTextX, 23.5);

    // Tarjeta estructurada de metadatos de emisión (2 columnas x 2 filas)
    let cursorY = 36;
    const cardHeight = 30;
    const midX = marginX + contentWidth / 2;
    const row2Y = cursorY + 16;

    doc.setFillColor(...lightBg);
    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, contentWidth, cardHeight, 2.5, 2.5, "FD");

    // Divisores internos sutiles
    doc.line(marginX + 3, row2Y, marginX + contentWidth - 3, row2Y);
    doc.line(midX, cursorY + 3, midX, cursorY + cardHeight - 3);

    const drawMetaCell = (
        x: number,
        y: number,
        label: string,
        primaryValue: string,
        secondaryValue?: string,
        maxWidth = contentWidth / 2 - 8
    ) => {
        doc.setTextColor(...slate);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.text(label.toUpperCase(), x, y);

        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        const primaryLines = doc.splitTextToSize(primaryValue, maxWidth);
        doc.text(primaryLines[0] || primaryValue, x, y + 4.8);

        if (secondaryValue) {
            doc.setTextColor(...slate);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            const secLines = doc.splitTextToSize(secondaryValue, maxWidth);
            doc.text(secLines[0] || secondaryValue, x, y + 9.2);
        }
    };

    const dbLabel = formatDatabaseVersion(
        snapshot.metadata.database.engine,
        snapshot.metadata.database.version
    );

    // Fila 1
    drawMetaCell(
        marginX + 4,
        cursorY + 5,
        "Emitido por",
        snapshot.metadata.generatedBy.name,
        `${snapshot.metadata.generatedBy.email}  •  Rol: ${snapshot.metadata.generatedBy.roleCode}`
    );
    drawMetaCell(
        midX + 4,
        cursorY + 5,
        "Fecha y hora de emisión",
        formatDateTime(snapshot.metadata.generatedAt),
        `Esquema auditado: ${snapshot.metadata.database.schema}`
    );

    // Fila 2
    drawMetaCell(
        marginX + 4,
        row2Y + 4.8,
        "Motor de Base de Datos",
        dbLabel
    );
    drawMetaCell(
        midX + 4,
        row2Y + 4.8,
        "Cobertura de Auditoría",
        `${snapshot.metadata.database.tableCount} tablas  •  ${snapshot.metadata.database.totalRecords.toLocaleString("es-EC")} registros totales`
    );

    cursorY += cardHeight + 8;

    const addSectionTitle = (title: string) => {
        if (cursorY > pageHeight - 30) {
            doc.addPage();
            cursorY = 18;
        }
        doc.setTextColor(...navy);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.text(title, marginX, cursorY);
        cursorY += 4;
    };

    const getLastY = () => {
        const last = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
        return (last?.finalY ?? cursorY) + 8;
    };

    // 1. Resumen Ejecutivo de Métricas
    addSectionTitle("1. Resumen Ejecutivo de Indicadores");
    const { users, appointments, academic } = snapshot.summaryMetrics;
    autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [["Dominio", "Indicador", "Valor"]],
        body: [
            ["Usuarios y Accesos", "Total de cuentas registradas", String(users.total)],
            ["Usuarios y Accesos", "Cuentas activas / inactivas", `${users.active} activas / ${users.inactive} inactivas`],
            ["Citas Presenciales", "Total de citas registradas", String(appointments.total)],
            [
                "Citas Presenciales",
                "Activas / Completadas / Canceladas",
                `${appointments.active} / ${appointments.completed} / ${appointments.cancelled}`,
            ],
            ["Citas Presenciales", "Citas con acuerdos o notas registradas", String(appointments.withNotes)],
            ["Dominio Académico", "Doctorandos registrados", String(academic.doctorandos)],
            ["Dominio Académico", "Expedientes doctorales / Adendas / Devengamientos", `${academic.expedientes} / ${academic.adendas} / ${academic.devengamientos}`],
            ["Dominio Académico", "Expedientes con alerta legal activa", String(academic.alertasLegales)],
            [
                "Catálogos Institucionales",
                "Facultades / Carreras / Instituciones / Programas / Convenios",
                `${academic.facultades} / ${academic.carreras} / ${academic.institucionesDestino} / ${academic.programasDoctorales} / ${academic.convenios}`,
            ],
        ],
        headStyles: { fillColor: navy, fontSize: 8.5 },
        bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: lightBg },
    });
    cursorY = getLastY();

    // 2. Inventario Estructural de Base de Datos
    addSectionTitle("2. Inventario Estructural de Tablas (PostgreSQL)");
    autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [["Tabla", "Registros", "Columnas", "Clave Primaria", "FKs", "Índices"]],
        body: snapshot.tableInventory.map((t) => [
            t.tableName,
            t.rowCount.toLocaleString("es-EC"),
            String(t.columnCount),
            t.primaryKey,
            String(t.foreignKeysCount),
            String(t.indexesCount),
        ]),
        headStyles: { fillColor: navy, fontSize: 8 },
        bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: lightBg },
    });
    cursorY = getLastY();

    // 3. Matriz de Roles y Permisos
    addSectionTitle("3. Matriz de Roles y Permisos");
    autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [["Código Rol", "Nombre", "Usuarios", "Permisos", "Detalle de Permisos"]],
        body: snapshot.rolesMatrix.map((r) => [
            r.code,
            r.name,
            String(r.userCount),
            String(r.permissionsCount),
            r.permissions.length > 0 ? r.permissions.join(", ") : "Sin permisos explícitos",
        ]),
        headStyles: { fillColor: navy, fontSize: 8 },
        bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
        columnStyles: { 4: { cellWidth: 72 } },
        alternateRowStyles: { fillColor: lightBg },
    });
    cursorY = getLastY();

    // 4. Directorio de Representantes UGD
    addSectionTitle("4. Directorio de Representantes UGD");
    autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [["ID", "Nombre", "Cargo", "Estado", "Cuenta Asociada", "Citas"]],
        body: snapshot.representatives.map((rep) => [
            String(rep.id),
            rep.name,
            rep.title,
            rep.status,
            rep.userEmail ? `${rep.userEmail} (${rep.userIsActive ? "Activa" : "Inactiva"})` : "Sin cuenta",
            String(rep.appointmentsCount),
        ]),
        headStyles: { fillColor: navy, fontSize: 8 },
        bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: lightBg },
    });
    cursorY = getLastY();

    // 5. Configuración Vigente del Sistema
    addSectionTitle("5. Parámetros de Configuración del Sistema (system_settings)");
    autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [["Clave", "Valor Vigente", "Última Actualización"]],
        body: snapshot.systemSettings.map((s) => [
            s.key,
            s.value || "-",
            formatDateTime(s.updatedAt),
        ]),
        headStyles: { fillColor: navy, fontSize: 8 },
        bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
        columnStyles: { 1: { cellWidth: 85 } },
        alternateRowStyles: { fillColor: lightBg },
    });
    cursorY = getLastY();

    // 6. Salud del Servidor y Verificación de Módulos API
    if (snapshot.apiAudit) {
        const { runtime, totals, modules, endpoints } = snapshot.apiAudit;

        addSectionTitle("6. Salud del Servidor y Verificación de Módulos API");
        autoTable(doc, {
            startY: cursorY,
            margin: { left: marginX, right: marginX },
            head: [["Componente / Servicio", "Estado / Valor", "Detalle Técnico"]],
            body: [
                [
                    "Base de Datos PostgreSQL (Ping)",
                    runtime.dbStatus,
                    `Latencia de verificación: ${runtime.dbPingMs} ms`,
                ],
                [
                    "Entorno y Tiempo Activo (Node.js)",
                    runtime.nodeEnv.toUpperCase(),
                    `Uptime del proceso: ${formatUptime(runtime.uptimeSeconds)}`,
                ],
                [
                    "Notificaciones en Tiempo Real (SSE)",
                    "OPERATIVO",
                    `${runtime.sseActiveConnections} cliente(s) conectado(s) actualmente`,
                ],
                [
                    "Cobertura de Módulos y Endpoints",
                    `${totals.operationalModules}/${totals.modules} operativos`,
                    `${totals.endpoints} endpoints (${totals.protectedEndpoints} protegidos JWT/RBAC, ${totals.publicEndpoints} públicos)`,
                ],
                ...runtime.envChecks.map((env) => [
                    `Variable de Entorno: ${env.variable}`,
                    env.configured ? "CONFIGURADA" : "FALTANTE",
                    env.configured
                        ? "Presente en el entorno de ejecución (valor protegido)"
                        : "No definida en el entorno actual",
                ]),
            ],
            headStyles: { fillColor: navy, fontSize: 8 },
            bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
            alternateRowStyles: { fillColor: lightBg },
            didParseCell: (data) => {
                if (data.section === "body" && data.column.index === 1) {
                    const txt = String(data.cell.raw || "");
                    if (txt === "OPERATIVO" || txt === "CONFIGURADA") {
                        data.cell.styles.textColor = [5, 150, 105];
                        data.cell.styles.fontStyle = "bold";
                    } else if (txt === "ERROR" || txt === "FALTANTE") {
                        data.cell.styles.textColor = [220, 38, 38];
                        data.cell.styles.fontStyle = "bold";
                    }
                }
            },
        });
        cursorY = getLastY();

        autoTable(doc, {
            startY: cursorY,
            margin: { left: marginX, right: marginX },
            head: [["Módulo API", "Ruta Base", "Endpoints", "Métodos", "Estado", "Latencia"]],
            body: modules.map((mod) => [
                mod.name,
                mod.basePath,
                String(mod.endpointCount),
                mod.methods.join(", ") || "-",
                mod.status,
                mod.latencyMs !== null ? `${mod.latencyMs} ms` : "-",
            ]),
            headStyles: { fillColor: navy, fontSize: 8 },
            bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
            alternateRowStyles: { fillColor: lightBg },
            didParseCell: (data) => {
                if (data.section === "body" && data.column.index === 4) {
                    const txt = String(data.cell.raw || "");
                    if (txt === "OPERATIVO") {
                        data.cell.styles.textColor = [5, 150, 105];
                        data.cell.styles.fontStyle = "bold";
                    } else if (txt === "ERROR") {
                        data.cell.styles.textColor = [220, 38, 38];
                        data.cell.styles.fontStyle = "bold";
                    }
                }
            },
        });
        cursorY = getLastY();

        // 7. Inventario Dinámico de Endpoints Registrados
        addSectionTitle("7. Inventario Dinámico de Endpoints Registrados (Express)");
        autoTable(doc, {
            startY: cursorY,
            margin: { left: marginX, right: marginX },
            head: [["Módulo", "Método", "Ruta", "Control de Acceso", "Estado"]],
            body: endpoints.map((ep) => [
                ep.module,
                ep.method,
                ep.path,
                ep.access,
                ep.moduleStatus,
            ]),
            headStyles: { fillColor: navy, fontSize: 8 },
            bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
            columnStyles: {
                1: { cellWidth: 16, fontStyle: "bold" },
                2: { cellWidth: 64 },
            },
            alternateRowStyles: { fillColor: lightBg },
            didParseCell: (data) => {
                if (data.section === "body" && data.column.index === 4) {
                    const txt = String(data.cell.raw || "");
                    if (txt === "OPERATIVO") {
                        data.cell.styles.textColor = [5, 150, 105];
                        data.cell.styles.fontStyle = "bold";
                    } else if (txt === "ERROR") {
                        data.cell.styles.textColor = [220, 38, 38];
                        data.cell.styles.fontStyle = "bold";
                    }
                }
            },
        });
    }

    // Pie de página y numeración en todas las páginas
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(226, 232, 240);
        doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
        doc.setTextColor(...slate);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.text(
            "Documento confidencial de auditoría técnica — Unidad de Gestión de Doctorados (UCE)",
            marginX,
            pageHeight - 7
        );
        doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 7, { align: "right" });
    }

    const dateStamp = getFileDateStamp(snapshot.metadata.generatedAt);
    doc.save(`UGD_Auditoria_Sistema_${dateStamp}.pdf`);
}

// Paleta institucional UCE / UGD y semáforos para el libro Excel de Auditoría
const AUDIT_UCE_NAVY = "FF172D4D";
const AUDIT_UCE_NAVY_SUBTLE = "FFEDF2F8";
const AUDIT_UCE_GOLD = "FFB89643";
const AUDIT_UCE_BORDER = "FFD8E0EA";
const AUDIT_UCE_ZEBRA = "FFF5F8FC";
const AUDIT_TEXT_DARK = "FF1E293B";
const AUDIT_TEXT_MUTED = "FF475569";
const AUDIT_WHITE = "FFFFFFFF";

const AUDIT_BADGE_GREEN = { bg: "FFDCFCE7", fg: "FF166534" };
const AUDIT_BADGE_AMBER = { bg: "FFFEF3C7", fg: "FF92400E" };
const AUDIT_BADGE_RED = { bg: "FFFEE2E2", fg: "FF991B1B" };
const AUDIT_BADGE_BLUE = { bg: "FFDBEAFE", fg: "FF1E40AF" };

const AUDIT_THIN_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
    left: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
    bottom: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
    right: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
};

interface AuditSheetColumn {
    header: string;
    key: string;
    width: number;
    align?: "left" | "center" | "right";
    wrapText?: boolean;
    isNumber?: boolean;
    statusBadge?: boolean;
}

interface AuditSheetConfig {
    name: string;
    sectionTitle: string;
    subtitle: string;
    columns: AuditSheetColumn[];
    rows: Record<string, string | number | null | undefined>[];
    totalRow?: {
        labelColumnIndex: number;
        label?: string;
        sumColumnIndices: number[];
    };
}

function getStatusBadgeColors(raw: unknown): { bg: string; fg: string } | null {
    if (raw === null || raw === undefined) return null;
    const text = String(raw).trim();
    const lower = text.toLowerCase();

    if (
        text === "OPERATIVO" ||
        text === "CONFIGURADA" ||
        lower === "activo" ||
        text === "Sí"
    ) {
        return AUDIT_BADGE_GREEN;
    }

    if (lower === "pausado" || text === "Público") {
        return AUDIT_BADGE_AMBER;
    }

    if (text === "FALTANTE" || text === "ERROR" || text === "No") {
        return AUDIT_BADGE_RED;
    }

    if (text === "Protegido (JWT/RBAC)" || text.startsWith("Protegido")) {
        return AUDIT_BADGE_BLUE;
    }

    return null;
}

function getExcelColumnLetter(colIndex1Based: number): string {
    let dividend = colIndex1Based;
    let letter = "";
    while (dividend > 0) {
        const modulo = (dividend - 1) % 26;
        letter = String.fromCharCode(65 + modulo) + letter;
        dividend = Math.floor((dividend - modulo) / 26);
    }
    return letter;
}

function addStyledAuditSheet(
    workbook: ExcelJS.Workbook,
    config: AuditSheetConfig
): ExcelJS.Worksheet {
    const { name, sectionTitle, subtitle, columns, rows, totalRow } = config;
    const totalCols = Math.max(1, columns.length);

    const worksheet = workbook.addWorksheet(name.slice(0, 31), {
        properties: { defaultRowHeight: 20 },
        pageSetup: {
            orientation: "landscape",
            paperSize: 9,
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

    worksheet.columns = columns.map((col) => ({
        key: col.key,
        width: Math.max(10, col.width),
    }));

    // 1. Cabecera superior compacta UCE
    const titleRow = worksheet.addRow([
        `UNIVERSIDAD CENTRAL DEL ECUADOR (UGD) — ${sectionTitle}`,
    ]);
    worksheet.mergeCells(titleRow.number, 1, titleRow.number, totalCols);
    titleRow.height = 26;
    const titleCell = titleRow.getCell(1);
    titleCell.font = { name: "Calibri", size: 11.5, bold: true, color: { argb: AUDIT_WHITE } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AUDIT_UCE_NAVY } };
    titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    // 2. Subtítulo con franja dorada institucional (#B89643)
    const subRow = worksheet.addRow([subtitle]);
    worksheet.mergeCells(subRow.number, 1, subRow.number, totalCols);
    subRow.height = 20;
    const subCell = subRow.getCell(1);
    subCell.font = { name: "Calibri", size: 9.5, color: { argb: AUDIT_TEXT_MUTED } };
    subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AUDIT_UCE_NAVY_SUBTLE } };
    subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    for (let c = 1; c <= totalCols; c++) {
        subRow.getCell(c).border = {
            bottom: { style: "medium", color: { argb: AUDIT_UCE_GOLD } },
        };
    }

    // Separador compacto
    const spacerRow = worksheet.addRow([]);
    spacerRow.height = 6;

    // 3. Encabezados de tabla
    const headerRow = worksheet.addRow(columns.map((col) => col.header));
    headerRow.height = 26;
    columns.forEach((_, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: AUDIT_WHITE } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AUDIT_UCE_NAVY } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = {
            top: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
            left: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
            right: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
            bottom: { style: "medium", color: { argb: AUDIT_UCE_GOLD } },
        };
    });

    const firstDataRowNumber = headerRow.number + 1;

    // 4. Filas de datos con zebra-striping, wrapText y semáforos
    rows.forEach((rowObj, rowIdx) => {
        const isStriped = rowIdx % 2 === 1;
        const baseBg = isStriped ? AUDIT_UCE_ZEBRA : AUDIT_WHITE;
        const excelRow = worksheet.addRow([]);
        let estimatedLines = 1;

        columns.forEach((col, colIdx) => {
            const rawVal = rowObj[col.key];
            const cell = excelRow.getCell(colIdx + 1);
            const strVal = rawVal === null || rawVal === undefined ? "" : String(rawVal);

            if (col.isNumber && typeof rawVal === "number" && !Number.isNaN(rawVal)) {
                cell.value = rawVal;
                cell.numFmt = Number.isInteger(rawVal) ? "#,##0" : "#,##0.##";
            } else {
                cell.value = rawVal ?? "";
            }

            const badge = col.statusBadge ? getStatusBadgeColors(rawVal) : null;
            const shouldWrap =
                col.wrapText === true ||
                strVal.includes("\n") ||
                strVal.length > Math.max(12, col.width - 2);

            cell.font = {
                name: "Calibri",
                size: 10,
                bold: Boolean(badge),
                color: { argb: badge ? badge.fg : AUDIT_TEXT_DARK },
            };
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: badge ? badge.bg : baseBg },
            };
            cell.alignment = {
                vertical: "middle",
                horizontal:
                    col.align ??
                    (badge ? "center" : col.isNumber ? "right" : "left"),
                wrapText: shouldWrap,
            };
            cell.border = AUDIT_THIN_BORDER;

            if (shouldWrap && strVal.length > 0) {
                const charsPerLine = Math.max(12, col.width - 2);
                const lines = strVal.split("\n").reduce((acc, segment) => {
                    return acc + Math.max(1, Math.ceil(segment.length / charsPerLine));
                }, 0);
                if (lines > estimatedLines) {
                    estimatedLines = Math.min(lines, 10);
                }
            }
        });

        excelRow.height = estimatedLines > 1 ? Math.max(22, estimatedLines * 14.5 + 6) : 21;
    });

    const lastDataRowNumber = firstDataRowNumber + rows.length - 1;

    // 5. Fila opcional de Total con fórmula =SUM(...)
    if (totalRow && rows.length > 0) {
        const sumExcelRow = worksheet.addRow([]);
        sumExcelRow.height = 24;

        columns.forEach((col, colIdx) => {
            const cell = sumExcelRow.getCell(colIdx + 1);
            const isSumCol = totalRow.sumColumnIndices.includes(colIdx);

            if (colIdx === totalRow.labelColumnIndex) {
                cell.value = totalRow.label ?? "TOTAL";
            } else if (isSumCol) {
                const colLetter = getExcelColumnLetter(colIdx + 1);
                cell.value = {
                    formula: `SUM(${colLetter}${firstDataRowNumber}:${colLetter}${lastDataRowNumber})`,
                };
                cell.numFmt = "#,##0";
            } else {
                cell.value = "";
            }

            cell.font = {
                name: "Calibri",
                size: 10,
                bold: true,
                color: { argb: AUDIT_UCE_NAVY },
            };
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: AUDIT_UCE_NAVY_SUBTLE },
            };
            cell.alignment = {
                vertical: "middle",
                horizontal: isSumCol ? col.align ?? "right" : "left",
            };
            cell.border = {
                top: { style: "medium", color: { argb: AUDIT_UCE_NAVY } },
                left: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
                right: { style: "thin", color: { argb: AUDIT_UCE_BORDER } },
                bottom: { style: "medium", color: { argb: AUDIT_UCE_GOLD } },
            };
        });
    }

    // 6. AutoFilter sobre el encabezado y paneles congelados debajo del encabezado
    worksheet.autoFilter = {
        from: { row: headerRow.number, column: 1 },
        to: { row: headerRow.number, column: totalCols },
    };

    worksheet.views = [
        {
            state: "frozen",
            xSplit: 0,
            ySplit: headerRow.number,
            showGridLines: true,
        },
    ];

    return worksheet;
}

/**
 * Genera y descarga el libro Excel (.xlsx) multi-hoja de Auditoría del Sistema
 * con diseño institucional UCE usando carga dinámica de ExcelJS.
 */
export async function exportSystemAuditExcel(
    snapshot: SystemAuditSnapshot
): Promise<void> {
    const excelModule = await import("exceljs");
    const ExcelLib =
        (excelModule as unknown as { default?: typeof ExcelJS }).default ??
        excelModule;

    const workbook = new ExcelLib.Workbook();
    workbook.creator = "Unidad de Gestión de Doctorados (UGD) — UCE";
    workbook.created = new Date();
    workbook.modified = new Date();

    const subtitle = `Emitido: ${formatDateTime(snapshot.metadata.generatedAt)}  •  Auditor: ${snapshot.metadata.generatedBy.name} (${snapshot.metadata.generatedBy.roleCode})  •  Esquema: ${snapshot.metadata.database.schema}`;
    const dbLabel = formatDatabaseVersion(
        snapshot.metadata.database.engine,
        snapshot.metadata.database.version
    );
    const { users, appointments, academic } = snapshot.summaryMetrics;

    // 1. Resumen_Auditoria (paridad completa con el PDF)
    const resumenRows: Record<string, string | number>[] = [
        {
            Seccion: "Metadatos",
            Campo: "Institución",
            Valor: snapshot.metadata.institution,
            Detalle: "Unidad de Gestión de Doctorados (UGD) — Dirección General de Posgrado",
        },
        {
            Seccion: "Metadatos",
            Campo: "Sistema",
            Valor: snapshot.metadata.system,
            Detalle: `Esquema auditado: ${snapshot.metadata.database.schema}`,
        },
        {
            Seccion: "Metadatos",
            Campo: "Fecha y hora de emisión",
            Valor: formatDateTime(snapshot.metadata.generatedAt),
            Detalle: snapshot.metadata.generatedAt,
        },
        {
            Seccion: "Metadatos",
            Campo: "Emitido por",
            Valor: snapshot.metadata.generatedBy.name,
            Detalle: `${snapshot.metadata.generatedBy.email} • Rol: ${snapshot.metadata.generatedBy.roleCode}`,
        },
        {
            Seccion: "Motor BD y Cobertura",
            Campo: "Motor de Base de Datos",
            Valor: dbLabel,
            Detalle: snapshot.metadata.database.version,
        },
        {
            Seccion: "Motor BD y Cobertura",
            Campo: "Cobertura de Auditoría",
            Valor: `${snapshot.metadata.database.tableCount} tablas`,
            Detalle: `${snapshot.metadata.database.totalRecords.toLocaleString("es-EC")} registros totales auditados`,
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Total de cuentas registradas",
            Valor: users.total,
            Detalle: `${users.active} activas / ${users.inactive} inactivas`,
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Total de citas presenciales",
            Valor: appointments.total,
            Detalle: `Activas: ${appointments.active} / Completadas: ${appointments.completed} / Canceladas: ${appointments.cancelled}`,
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Citas con acuerdos o notas registradas",
            Valor: appointments.withNotes,
            Detalle: "Seguimiento documentado en citas presenciales",
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Doctorandos registrados",
            Valor: academic.doctorandos,
            Detalle: `Expedientes: ${academic.expedientes} / Adendas: ${academic.adendas} / Devengamientos: ${academic.devengamientos}`,
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Expedientes con alerta legal activa",
            Valor: academic.alertasLegales,
            Detalle: "Seguimiento legal / sanción / cobro",
        },
        {
            Seccion: "Indicadores Ejecutivos",
            Campo: "Catálogos institucionales",
            Valor: `${academic.facultades} fac. / ${academic.carreras} carr.`,
            Detalle: `Instituciones destino: ${academic.institucionesDestino} • Programas doctorales: ${academic.programasDoctorales} • Convenios: ${academic.convenios}`,
        },
    ];

    if (snapshot.apiAudit) {
        const { runtime, totals } = snapshot.apiAudit;
        resumenRows.push(
            {
                Seccion: "Salud del Servidor",
                Campo: "Base de Datos PostgreSQL (Ping)",
                Valor: runtime.dbStatus,
                Detalle: `Latencia de verificación: ${runtime.dbPingMs} ms`,
            },
            {
                Seccion: "Salud del Servidor",
                Campo: "Entorno y Tiempo Activo (Node.js)",
                Valor: runtime.nodeEnv.toUpperCase(),
                Detalle: `Uptime del proceso: ${formatUptime(runtime.uptimeSeconds)}`,
            },
            {
                Seccion: "Salud del Servidor",
                Campo: "Notificaciones en Tiempo Real (SSE)",
                Valor: "OPERATIVO",
                Detalle: `${runtime.sseActiveConnections} cliente(s) conectado(s) actualmente`,
            },
            {
                Seccion: "Salud del Servidor",
                Campo: "Cobertura de Módulos y Endpoints",
                Valor: `${totals.operationalModules}/${totals.modules} operativos`,
                Detalle: `${totals.endpoints} endpoints (${totals.protectedEndpoints} protegidos JWT/RBAC, ${totals.publicEndpoints} públicos)`,
            },
            ...runtime.envChecks.map((env) => ({
                Seccion: "Variables de Entorno",
                Campo: env.variable,
                Valor: env.configured ? "CONFIGURADA" : "FALTANTE",
                Detalle: env.configured
                    ? "Presente en el entorno de ejecución (valor protegido)"
                    : "No definida en el entorno actual",
            }))
        );
    }

    addStyledAuditSheet(workbook, {
        name: "Resumen_Auditoria",
        sectionTitle: "RESUMEN EJECUTIVO DE AUDITORÍA DEL SISTEMA",
        subtitle,
        columns: [
            { header: "Sección", key: "Seccion", width: 24 },
            { header: "Indicador / Campo", key: "Campo", width: 34, wrapText: true },
            {
                header: "Valor / Estado",
                key: "Valor",
                width: 26,
                wrapText: true,
                statusBadge: true,
            },
            { header: "Detalle Técnico", key: "Detalle", width: 52, wrapText: true },
        ],
        rows: resumenRows,
    });

    // 2. Inventario_Tablas (con fila de Total =SUM(...))
    addStyledAuditSheet(workbook, {
        name: "Inventario_Tablas",
        sectionTitle: "INVENTARIO ESTRUCTURAL DE TABLAS (POSTGRESQL)",
        subtitle,
        columns: [
            { header: "Tabla", key: "Tabla", width: 30 },
            { header: "Registros", key: "Registros", width: 15, isNumber: true, align: "right" },
            { header: "Columnas", key: "Columnas", width: 13, isNumber: true, align: "center" },
            { header: "Clave Primaria", key: "Clave_Primaria", width: 24 },
            {
                header: "Claves Foráneas",
                key: "Claves_Foraneas",
                width: 16,
                isNumber: true,
                align: "center",
            },
            { header: "Índices", key: "Indices", width: 13, isNumber: true, align: "center" },
        ],
        rows: snapshot.tableInventory.map((t) => ({
            Tabla: t.tableName,
            Registros: t.rowCount,
            Columnas: t.columnCount,
            Clave_Primaria: t.primaryKey,
            Claves_Foraneas: t.foreignKeysCount,
            Indices: t.indexesCount,
        })),
        totalRow: {
            labelColumnIndex: 0,
            label: "TOTAL REGISTROS",
            sumColumnIndices: [1],
        },
    });

    // 3. Roles_Permisos
    addStyledAuditSheet(workbook, {
        name: "Roles_Permisos",
        sectionTitle: "MATRIZ DE ROLES Y PERMISOS (RBAC)",
        subtitle,
        columns: [
            { header: "Código", key: "Codigo", width: 22 },
            { header: "Nombre", key: "Nombre", width: 24, wrapText: true },
            { header: "Descripción", key: "Descripcion", width: 36, wrapText: true },
            {
                header: "Usuarios Asignados",
                key: "Usuarios_Asignados",
                width: 18,
                isNumber: true,
                align: "center",
            },
            {
                header: "Total Permisos",
                key: "Total_Permisos",
                width: 15,
                isNumber: true,
                align: "center",
            },
            { header: "Permisos", key: "Permisos", width: 60, wrapText: true },
        ],
        rows: snapshot.rolesMatrix.map((r) => ({
            Codigo: r.code,
            Nombre: r.name,
            Descripcion: r.description || "—",
            Usuarios_Asignados: r.userCount,
            Total_Permisos: r.permissionsCount,
            Permisos: r.permissions.length > 0 ? r.permissions.join(", ") : "Sin permisos explícitos",
        })),
    });

    // 4. Representantes
    addStyledAuditSheet(workbook, {
        name: "Representantes",
        sectionTitle: "DIRECTORIO DE REPRESENTANTES UGD",
        subtitle,
        columns: [
            { header: "ID", key: "ID", width: 8, isNumber: true, align: "center" },
            { header: "Nombre", key: "Nombre", width: 28, wrapText: true },
            { header: "Cargo", key: "Cargo", width: 28, wrapText: true },
            { header: "Ubicación", key: "Ubicacion", width: 28, wrapText: true },
            { header: "Estado", key: "Estado", width: 14, align: "center", statusBadge: true },
            { header: "Correo Cuenta", key: "Correo_Cuenta", width: 30 },
            {
                header: "Cuenta Activa",
                key: "Cuenta_Activa",
                width: 15,
                align: "center",
                statusBadge: true,
            },
            {
                header: "Total Citas",
                key: "Total_Citas",
                width: 13,
                isNumber: true,
                align: "center",
            },
        ],
        rows: snapshot.representatives.map((rep) => ({
            ID: rep.id,
            Nombre: rep.name,
            Cargo: rep.title,
            Ubicacion: rep.location,
            Estado: rep.status,
            Correo_Cuenta: rep.userEmail || "Sin cuenta",
            Cuenta_Activa: rep.userIsActive === null ? "N/A" : rep.userIsActive ? "Sí" : "No",
            Total_Citas: rep.appointmentsCount,
        })),
    });

    // 5. Configuracion_Sistema
    addStyledAuditSheet(workbook, {
        name: "Configuracion_Sistema",
        sectionTitle: "PARÁMETROS DE CONFIGURACIÓN DEL SISTEMA (system_settings)",
        subtitle,
        columns: [
            { header: "Clave", key: "Clave", width: 30 },
            { header: "Valor", key: "Valor", width: 48, wrapText: true },
            { header: "Descripción", key: "Descripcion", width: 38, wrapText: true },
            {
                header: "Última Actualización",
                key: "Ultima_Actualizacion",
                width: 22,
                align: "center",
            },
        ],
        rows: snapshot.systemSettings.map((s) => ({
            Clave: s.key,
            Valor: s.value || "—",
            Descripcion: s.description || "—",
            Ultima_Actualizacion: formatDateTime(s.updatedAt),
        })),
    });

    // 6. Estados_Expedientes (con fila de Total =SUM(...))
    const estadosRows = Object.entries(
        snapshot.summaryMetrics.academic.expedientesPorEstado
    ).map(([estado, total]) => ({
        Estado_Expediente: estado,
        Total: total,
    }));

    addStyledAuditSheet(workbook, {
        name: "Estados_Expedientes",
        sectionTitle: "DISTRIBUCIÓN DE EXPEDIENTES DOCTORALES POR ESTADO",
        subtitle,
        columns: [
            { header: "Estado Expediente", key: "Estado_Expediente", width: 32 },
            { header: "Total Registros", key: "Total", width: 18, isNumber: true, align: "right" },
        ],
        rows: estadosRows,
        totalRow:
            estadosRows.length > 0
                ? {
                      labelColumnIndex: 0,
                      label: "TOTAL EXPEDIENTES",
                      sumColumnIndices: [1],
                  }
                : undefined,
    });

    // 7 y 8. Salud_Modulos_API e Inventario_Endpoints
    if (snapshot.apiAudit) {
        addStyledAuditSheet(workbook, {
            name: "Salud_Modulos_API",
            sectionTitle: "SALUD Y VERIFICACIÓN DE MÓDULOS API",
            subtitle,
            columns: [
                { header: "Módulo", key: "Modulo", width: 24 },
                { header: "Ruta Base", key: "Ruta_Base", width: 26 },
                {
                    header: "Total Endpoints",
                    key: "Total_Endpoints",
                    width: 16,
                    isNumber: true,
                    align: "center",
                },
                { header: "Métodos", key: "Metodos", width: 24, wrapText: true },
                { header: "Estado", key: "Estado", width: 15, align: "center", statusBadge: true },
                {
                    header: "Latencia (ms)",
                    key: "Latencia_ms",
                    width: 15,
                    isNumber: true,
                    align: "right",
                },
                { header: "Error", key: "Error", width: 34, wrapText: true },
            ],
            rows: snapshot.apiAudit.modules.map((mod) => ({
                Modulo: mod.name,
                Ruta_Base: mod.basePath,
                Total_Endpoints: mod.endpointCount,
                Metodos: mod.methods.join(", ") || "—",
                Estado: mod.status,
                Latencia_ms: mod.latencyMs ?? "—",
                Error: mod.error || "—",
            })),
        });

        addStyledAuditSheet(workbook, {
            name: "Inventario_Endpoints",
            sectionTitle: "INVENTARIO DINÁMICO DE ENDPOINTS REGISTRADOS (EXPRESS)",
            subtitle,
            columns: [
                { header: "Módulo", key: "Modulo", width: 22 },
                { header: "Método", key: "Metodo", width: 12, align: "center" },
                { header: "Ruta", key: "Ruta", width: 46, wrapText: true },
                {
                    header: "Control de Acceso",
                    key: "Control_Acceso",
                    width: 24,
                    align: "center",
                    statusBadge: true,
                },
                {
                    header: "Estado Módulo",
                    key: "Estado_Modulo",
                    width: 16,
                    align: "center",
                    statusBadge: true,
                },
            ],
            rows: snapshot.apiAudit.endpoints.map((ep) => ({
                Modulo: ep.module,
                Metodo: ep.method,
                Ruta: ep.path,
                Control_Acceso: ep.access,
                Estado_Modulo: ep.moduleStatus,
            })),
        });
    }

    const dateStamp = getFileDateStamp(snapshot.metadata.generatedAt);
    const buffer = await workbook.xlsx.writeBuffer();
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer as ArrayBuffer);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    triggerDownload(blob, `UGD_Auditoria_Sistema_${dateStamp}.xlsx`);
}

/**
 * Genera y descarga el reporte estructurado de Auditoría del Sistema en formato CSV (UTF-8 con BOM).
 */
export function exportSystemAuditCsv(snapshot: SystemAuditSnapshot): void {
    const lines: string[] = [];
    const pushRow = (cells: unknown[]) => {
        lines.push(cells.map(escapeCsvCell).join(","));
    };

    pushRow(["SECCION", "CLAVE_O_ENTIDAD", "DETALLE_1", "DETALLE_2", "DETALLE_3", "DETALLE_4"]);

    pushRow(["METADATOS", "Institucion", snapshot.metadata.institution, "", "", ""]);
    pushRow(["METADATOS", "Sistema", snapshot.metadata.system, "", "", ""]);
    pushRow(["METADATOS", "Fecha_Emision", snapshot.metadata.generatedAt, "", "", ""]);
    pushRow([
        "METADATOS",
        "Emitido_Por",
        snapshot.metadata.generatedBy.name,
        snapshot.metadata.generatedBy.email,
        snapshot.metadata.generatedBy.roleCode,
        "",
    ]);
    pushRow([
        "METADATOS",
        "Base_De_Datos",
        snapshot.metadata.database.engine,
        snapshot.metadata.database.version,
        `${snapshot.metadata.database.tableCount} tablas`,
        `${snapshot.metadata.database.totalRecords} registros`,
    ]);

    for (const t of snapshot.tableInventory) {
        pushRow([
            "INVENTARIO_TABLA",
            t.tableName,
            `registros=${t.rowCount}`,
            `columnas=${t.columnCount}`,
            `pk=${t.primaryKey}`,
            `fks=${t.foreignKeysCount}; indices=${t.indexesCount}`,
        ]);
    }

    for (const r of snapshot.rolesMatrix) {
        pushRow([
            "ROL_PERMISOS",
            r.code,
            r.name,
            `usuarios=${r.userCount}`,
            `permisos=${r.permissionsCount}`,
            r.permissions.join(" | "),
        ]);
    }

    for (const rep of snapshot.representatives) {
        pushRow([
            "REPRESENTANTE",
            `#${rep.id} ${rep.name}`,
            rep.title,
            rep.status,
            rep.userEmail || "Sin cuenta",
            `citas=${rep.appointmentsCount}`,
        ]);
    }

    for (const s of snapshot.systemSettings) {
        pushRow(["CONFIGURACION", s.key, s.value, s.description || "", s.updatedAt, ""]);
    }

    if (snapshot.apiAudit) {
        const { runtime, modules, endpoints } = snapshot.apiAudit;
        pushRow([
            "SALUD_RUNTIME",
            "PostgreSQL_Ping",
            runtime.dbStatus,
            `${runtime.dbPingMs} ms`,
            `env=${runtime.nodeEnv}`,
            `uptime=${formatUptime(runtime.uptimeSeconds)}; sse=${runtime.sseActiveConnections}`,
        ]);
        for (const env of runtime.envChecks) {
            pushRow(["ENV_CHECK", env.variable, env.configured ? "CONFIGURADA" : "FALTANTE", "", "", ""]);
        }
        for (const mod of modules) {
            pushRow([
                "MODULO_API",
                mod.name,
                mod.basePath,
                mod.status,
                mod.latencyMs !== null ? `${mod.latencyMs} ms` : "-",
                `endpoints=${mod.endpointCount}; metodos=${mod.methods.join("|")}`,
            ]);
        }
        for (const ep of endpoints) {
            pushRow(["ENDPOINT_API", ep.module, ep.method, ep.path, ep.access, ep.moduleStatus]);
        }
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const dateStamp = getFileDateStamp(snapshot.metadata.generatedAt);
    triggerDownload(blob, `UGD_Auditoria_Sistema_${dateStamp}.csv`);
}
