import {
    DoctorandoReportRow,
    formatExpedienteStatus,
    formatDevengamientoStatus,
    formatAccountStatus,
} from "@/services/report.service";
import type { ExportColumn, ExportMetadata } from "./core/types";

export type ReportExportColumn = ExportColumn<DoctorandoReportRow>;
export type ReportExportMetadata = ExportMetadata;

export const REPORT_EXPORT_COLUMNS: ReportExportColumn[] = [
    {
        key: "index",
        header: "N°",
        xlsWidth: 6,
        includeInPdf: true,
        pdfWidth: 9,
        pdfHalign: "center",
        getValue: (_row, index) => String(index + 1),
    },
    {
        key: "cedula",
        header: "Cédula",
        xlsWidth: 14,
        includeInPdf: true,
        pdfWidth: 21,
        getValue: (row) => row.cedula || "—",
    },
    {
        key: "nombreCompleto",
        header: "Apellidos y Nombres",
        xlsWidth: 32,
        includeInPdf: true,
        getValue: (row) => `${row.apellidos} ${row.nombres}`.trim() || row.nombreCompleto,
    },
    {
        key: "correoInstitucional",
        header: "Correo Institucional",
        xlsWidth: 30,
        includeInPdf: false,
        getValue: (row) => row.correoInstitucional || "—",
    },
    {
        key: "telefono",
        header: "Teléfono",
        xlsWidth: 15,
        includeInPdf: false,
        getValue: (row) => row.telefono || "—",
    },
    {
        key: "facultad",
        header: "Facultad",
        xlsWidth: 28,
        includeInPdf: true,
        getValue: (row) => row.facultad || "Sin facultad",
    },
    {
        key: "carrera",
        header: "Carrera",
        xlsWidth: 26,
        includeInPdf: false,
        getValue: (row) => row.carrera || "Sin carrera",
    },
    {
        key: "paisDestino",
        header: "País Destino",
        xlsWidth: 18,
        includeInPdf: true,
        getValue: (row) => row.paisDestino || "Sin registrar",
    },
    {
        key: "institucionDestino",
        header: "Universidad Destino",
        xlsWidth: 34,
        includeInPdf: true,
        getValue: (row) => row.institucionDestino || "Sin registrar",
    },
    {
        key: "programaDoctoral",
        header: "Programa Doctoral",
        xlsWidth: 34,
        includeInPdf: true,
        getValue: (row) => row.programaDoctoral || "Sin registrar",
    },
    {
        key: "convenio",
        header: "Convenio",
        xlsWidth: 24,
        includeInPdf: false,
        getValue: (row) => row.convenio || "—",
    },
    {
        key: "tipoFinanciamiento",
        header: "Financiamiento",
        xlsWidth: 18,
        includeInPdf: true,
        getValue: (row) => row.tipoFinanciamiento || "Sin registrar",
    },
    {
        key: "estadoExpediente",
        header: "Estado Expediente",
        xlsWidth: 20,
        includeInPdf: true,
        getValue: (row) => formatExpedienteStatus(row.estadoExpediente),
    },
    {
        key: "estadoDevengamiento",
        header: "Devengamiento",
        xlsWidth: 18,
        includeInPdf: true,
        getValue: (row) => formatDevengamientoStatus(row.estadoDevengamiento),
    },
    {
        key: "estadoCuenta",
        header: "Estado Cuenta",
        xlsWidth: 16,
        includeInPdf: false,
        getValue: (row) => formatAccountStatus(row.estadoCuenta),
    },
];
