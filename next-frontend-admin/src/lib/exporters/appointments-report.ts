import type { Appointment } from "@/services/appointment.service";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import type { ExportColumn, ExportMetadata } from "./core/types";
import { exportRowsToCsv } from "./core/generic-csv";
import { exportRowsToXlsx } from "./core/generic-xlsx";
import { exportRowsToPdf } from "./core/generic-pdf";
import type { ExportFormatId } from "./index";

function normalizeAppointmentDate(fecha?: string): string {
    if (!fecha) return "—";
    return String(fecha).split("T")[0] || "—";
}

function normalizeAppointmentTime(hora?: string | number): string {
    if (hora === undefined || hora === null) return "—";
    const str = String(hora).trim();
    if (/^\d{1,2}$/.test(str)) {
        return `${str.padStart(2, "0")}:00`;
    }
    return str.slice(0, 5) || "—";
}

function formatAuditTimestamp(iso?: string | null): string {
    if (!iso) return "—";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return String(iso);
    return new Intl.DateTimeFormat("es-EC", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(parsed);
}

export const APPOINTMENTS_EXPORT_COLUMNS: ExportColumn<Appointment>[] = [
    {
        key: "index",
        header: "N°",
        xlsWidth: 6,
        xlsAlign: "center",
        xlsFormat: "number",
        includeInPdf: false,
        getValue: (_row, index) => String(index + 1),
    },
    {
        key: "id",
        header: "ID Cita",
        xlsWidth: 10,
        xlsAlign: "center",
        includeInPdf: true,
        pdfWidth: 14,
        pdfHalign: "center",
        getValue: (row) => `#${row.id}`,
    },
    {
        key: "fecha",
        header: "Fecha",
        xlsWidth: 14,
        xlsAlign: "center",
        xlsFormat: "date",
        includeInPdf: true,
        pdfWidth: 20,
        pdfHalign: "center",
        getValue: (row) => normalizeAppointmentDate(row.fecha),
    },
    {
        key: "hora",
        header: "Hora",
        xlsWidth: 9,
        xlsAlign: "center",
        xlsFormat: "text",
        includeInPdf: true,
        pdfWidth: 13,
        pdfHalign: "center",
        getValue: (row) => normalizeAppointmentTime(row.hora_inicio),
    },
    {
        key: "estado",
        header: "Estado",
        xlsWidth: 18,
        xlsAlign: "center",
        includeInPdf: true,
        pdfWidth: 23,
        getValue: (row) => getAppointmentStatusMeta(row.estado).label,
    },
    {
        key: "estudiante",
        header: "Estudiante",
        xlsWidth: 28,
        includeInPdf: true,
        getValue: (row) => {
            const base = row.usuario_nombre || row.user_nombre || "—";
            const count = row.participants?.length || 0;
            return count > 0 ? `${base} (+${count} acomp.)` : base;
        },
    },
    {
        key: "acompanantes",
        header: "Acompañantes (Reunión Grupal)",
        xlsWidth: 34,
        includeInPdf: false,
        getValue: (row) =>
            row.participants && row.participants.length > 0
                ? row.participants.map((p) => p.nombre).join(", ")
                : "Individual",
    },
    {
        key: "cedula",
        header: "Cédula",
        xlsWidth: 15,
        xlsAlign: "center",
        xlsFormat: "text",
        includeInPdf: true,
        pdfWidth: 21,
        getValue: (row) => row.usuario_cedula || "—",
    },
    {
        key: "correo",
        header: "Correo Institucional",
        xlsWidth: 28,
        includeInPdf: false,
        getValue: (row) => row.usuario_email || row.user_email || "—",
    },
    {
        key: "asesor",
        header: "Asesor / Representante UGD",
        xlsWidth: 26,
        includeInPdf: true,
        getValue: (row) => row.representative_nombre || row.lab_nombre || "—",
    },
    {
        key: "materia",
        header: "Motivo / Asunto",
        xlsWidth: 48,
        includeInPdf: true,
        getValue: (row) => row.materia || "—",
    },
    {
        key: "attended_by",
        header: "Atendido por",
        xlsWidth: 24,
        includeInPdf: true,
        getValue: (row) =>
            (row.attended_by || "").trim() ||
            row.representative_nombre ||
            row.lab_nombre ||
            "Sin registro",
    },
    {
        key: "attended_at",
        header: "Fecha de Atención",
        xlsWidth: 19,
        includeInPdf: false,
        getValue: (row) => formatAuditTimestamp(row.attended_at),
    },
    {
        key: "notes",
        header: "Conclusiones / Acuerdos",
        xlsWidth: 42,
        includeInPdf: true,
        getValue: (row) => (row.notes || "").trim() || "Sin notas registradas",
    },
];

const APPOINTMENTS_PDF_COLUMNS: ExportColumn<Appointment>[] = APPOINTMENTS_EXPORT_COLUMNS.map(
    (col) => {
        if (col.key !== "notes") return col;
        return {
            ...col,
            pdfWidth: 20,
            pdfHalign: "center",
            getValue: (row) => ((row.notes || "").trim().length > 0 ? "Sí" : "No"),
        };
    }
);

const APPOINTMENTS_FILE_PREFIX = "auditoria-citas-ugd";

export async function exportAppointmentsReport(
    format: ExportFormatId,
    appointments: Appointment[],
    meta?: ExportMetadata
): Promise<string> {
    switch (format) {
        case "xlsx":
        case "xlsx-padron":
            return exportRowsToXlsx(appointments, APPOINTMENTS_EXPORT_COLUMNS, {
                filePrefix: APPOINTMENTS_FILE_PREFIX,
                sheetName: "Auditoría Citas UGD",
                defaultTitle: "REPORTE DE AUDITORÍA Y CONSTANCIA DE CITAS PRESENCIALES — UGD",
                emptyFilterLabel: "Sin filtros específicos (Historial completo)",
                meta,
                freezeColumns: 3,
            });
        case "csv":
            return exportRowsToCsv(
                appointments,
                APPOINTMENTS_EXPORT_COLUMNS,
                APPOINTMENTS_FILE_PREFIX
            );
        case "pdf":
            return exportRowsToPdf(appointments, APPOINTMENTS_PDF_COLUMNS, {
                filePrefix: APPOINTMENTS_FILE_PREFIX,
                defaultTitle: "REPORTE DE AUDITORÍA DE CITAS PRESENCIALES — UGD",
                emptyFilterLabel: "Sin filtros específicos (Historial completo)",
                meta,
            });
        default: {
            const exhaustiveCheck: never = format;
            throw new Error(`Formato de exportación no soportado: ${exhaustiveCheck}`);
        }
    }
}
