import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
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

/**
 * Genera y descarga el libro Excel (.xlsx) multi-hoja de Auditoría del Sistema.
 */
export function exportSystemAuditExcel(snapshot: SystemAuditSnapshot): void {
    const wb = XLSX.utils.book_new();

    const resumenRows = [
        { Seccion: "Metadatos", Campo: "Institución", Valor: snapshot.metadata.institution },
        { Seccion: "Metadatos", Campo: "Sistema", Valor: snapshot.metadata.system },
        { Seccion: "Metadatos", Campo: "Fecha de Emisión", Valor: formatDateTime(snapshot.metadata.generatedAt) },
        {
            Seccion: "Metadatos",
            Campo: "Emitido Por",
            Valor: `${snapshot.metadata.generatedBy.name} (${snapshot.metadata.generatedBy.email})`,
        },
        { Seccion: "Base de Datos", Campo: "Motor", Valor: snapshot.metadata.database.engine },
        { Seccion: "Base de Datos", Campo: "Versión", Valor: snapshot.metadata.database.version },
        { Seccion: "Base de Datos", Campo: "Total Tablas", Valor: snapshot.metadata.database.tableCount },
        { Seccion: "Base de Datos", Campo: "Total Registros", Valor: snapshot.metadata.database.totalRecords },
        { Seccion: "Usuarios", Campo: "Total", Valor: snapshot.summaryMetrics.users.total },
        { Seccion: "Usuarios", Campo: "Activos", Valor: snapshot.summaryMetrics.users.active },
        { Seccion: "Usuarios", Campo: "Inactivos", Valor: snapshot.summaryMetrics.users.inactive },
        { Seccion: "Citas", Campo: "Total", Valor: snapshot.summaryMetrics.appointments.total },
        { Seccion: "Citas", Campo: "Activas", Valor: snapshot.summaryMetrics.appointments.active },
        { Seccion: "Citas", Campo: "Completadas", Valor: snapshot.summaryMetrics.appointments.completed },
        { Seccion: "Citas", Campo: "Canceladas", Valor: snapshot.summaryMetrics.appointments.cancelled },
        { Seccion: "Citas", Campo: "Con Acuerdos/Notas", Valor: snapshot.summaryMetrics.appointments.withNotes },
        { Seccion: "Académico", Campo: "Doctorandos", Valor: snapshot.summaryMetrics.academic.doctorandos },
        { Seccion: "Académico", Campo: "Expedientes Doctorales", Valor: snapshot.summaryMetrics.academic.expedientes },
        { Seccion: "Académico", Campo: "Adendas de Contrato", Valor: snapshot.summaryMetrics.academic.adendas },
        { Seccion: "Académico", Campo: "Devengamientos", Valor: snapshot.summaryMetrics.academic.devengamientos },
        { Seccion: "Académico", Campo: "Alertas Legales Activas", Valor: snapshot.summaryMetrics.academic.alertasLegales },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resumenRows), "Resumen_Auditoria");

    const tablasRows = snapshot.tableInventory.map((t) => ({
        Tabla: t.tableName,
        Registros: t.rowCount,
        Columnas: t.columnCount,
        Clave_Primaria: t.primaryKey,
        Claves_Foraneas: t.foreignKeysCount,
        Indices: t.indexesCount,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tablasRows), "Inventario_Tablas");

    const rolesRows = snapshot.rolesMatrix.map((r) => ({
        Codigo: r.code,
        Nombre: r.name,
        Descripcion: r.description || "",
        Usuarios_Asignados: r.userCount,
        Total_Permisos: r.permissionsCount,
        Permisos: r.permissions.join(", "),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rolesRows), "Roles_Permisos");

    const repsRows = snapshot.representatives.map((rep) => ({
        ID: rep.id,
        Nombre: rep.name,
        Cargo: rep.title,
        Ubicacion: rep.location,
        Estado: rep.status,
        Correo_Cuenta: rep.userEmail || "Sin cuenta",
        Cuenta_Activa: rep.userIsActive === null ? "N/A" : rep.userIsActive ? "Sí" : "No",
        Total_Citas: rep.appointmentsCount,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(repsRows), "Representantes");

    const settingsRows = snapshot.systemSettings.map((s) => ({
        Clave: s.key,
        Valor: s.value,
        Descripcion: s.description || "",
        Ultima_Actualizacion: formatDateTime(s.updatedAt),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(settingsRows), "Configuracion_Sistema");

    const estadosRows = Object.entries(snapshot.summaryMetrics.academic.expedientesPorEstado).map(
        ([estado, total]) => ({
            Estado_Expediente: estado,
            Total: total,
        })
    );
    if (estadosRows.length > 0) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(estadosRows), "Estados_Expedientes");
    }

    if (snapshot.apiAudit) {
        const modulosRows = snapshot.apiAudit.modules.map((mod) => ({
            Modulo: mod.name,
            Ruta_Base: mod.basePath,
            Total_Endpoints: mod.endpointCount,
            Metodos: mod.methods.join(", "),
            Estado: mod.status,
            Latencia_ms: mod.latencyMs ?? "",
            Error: mod.error || "",
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(modulosRows), "Salud_Modulos_API");

        const endpointsRows = snapshot.apiAudit.endpoints.map((ep) => ({
            Modulo: ep.module,
            Metodo: ep.method,
            Ruta: ep.path,
            Control_Acceso: ep.access,
            Estado_Modulo: ep.moduleStatus,
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(endpointsRows), "Inventario_Endpoints");
    }

    const dateStamp = getFileDateStamp(snapshot.metadata.generatedAt);
    XLSX.writeFile(wb, `UGD_Auditoria_Sistema_${dateStamp}.xlsx`);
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
