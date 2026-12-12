import {
    type DoctorandoReportAdenda,
    type DoctorandoReportRow,
    formatAccountStatus,
    formatDevengamientoStatus,
    formatExpedienteStatus,
} from "@/services/report.service";
import type { ExportColumn, ExportColumnGroup } from "./core/types";
import { exportRowsToXlsx } from "./core/generic-xlsx";
import type { ReportExportMetadata } from "./report-columns";

const ADENDA_NUMERALS = ["I", "II", "III", "IV", "V"] as const;

const PADRON_COLUMN_GROUPS: ExportColumnGroup[] = [
    {
        id: "identificacion",
        label: "DATOS PERSONALES E IDENTIFICACIÓN",
        headerFillArgb: "FF172D4D",
        subHeaderFillArgb: "FF223C63",
    },
    {
        id: "academico_uce",
        label: "FORMACIÓN ACADÉMICA UCE",
        headerFillArgb: "FF1F4266",
        subHeaderFillArgb: "FF2A547F",
    },
    {
        id: "programa_tesis",
        label: "PROGRAMA DOCTORAL Y TESIS",
        headerFillArgb: "FF1B4B5A",
        subHeaderFillArgb: "FF256173",
    },
    {
        id: "convenio_financiamiento",
        label: "CONVENIO Y FINANCIAMIENTO",
        headerFillArgb: "FF2F4568",
        subHeaderFillArgb: "FF3D5882",
    },
    {
        id: "contrato_inicial",
        label: "CONTRATO INICIAL",
        headerFillArgb: "FF5C4B24",
        subHeaderFillArgb: "FF75602E",
    },
    {
        id: "adenda_1",
        label: "ADENDA I",
        headerFillArgb: "FF2D3E55",
        subHeaderFillArgb: "FF3B516E",
    },
    {
        id: "adenda_2",
        label: "ADENDA II",
        headerFillArgb: "FF3A4A61",
        subHeaderFillArgb: "FF4A5E7A",
    },
    {
        id: "adenda_3",
        label: "ADENDA III",
        headerFillArgb: "FF2D3E55",
        subHeaderFillArgb: "FF3B516E",
    },
    {
        id: "adenda_4",
        label: "ADENDA IV",
        headerFillArgb: "FF3A4A61",
        subHeaderFillArgb: "FF4A5E7A",
    },
    {
        id: "adenda_5",
        label: "ADENDA V",
        headerFillArgb: "FF2D3E55",
        subHeaderFillArgb: "FF3B516E",
    },
    {
        id: "estado_observaciones",
        label: "ESTADO Y OBSERVACIONES",
        headerFillArgb: "FF475569",
        subHeaderFillArgb: "FF5B6B82",
    },
    {
        id: "devengamiento",
        label: "DEVENGAMIENTO Y REGISTRO SENESCYT",
        headerFillArgb: "FF1D4D44",
        subHeaderFillArgb: "FF28665A",
    },
];

function getAdendaByNumber(
    row: DoctorandoReportRow,
    numero: number
): DoctorandoReportAdenda | undefined {
    return row.adendas?.find((a) => a.numeroAdenda === numero);
}

function buildAdendaColumns(numero: number, numeral: string): ExportColumn<DoctorandoReportRow>[] {
    const groupId = `adenda_${numero}`;
    return [
        {
            key: `adenda_${numero}_inicio`,
            header: `Adenda ${numeral} Inicio`,
            xlsWidth: 15,
            xlsFormat: "date",
            xlsAlign: "center",
            xlsGroup: groupId,
            getValue: (row) => getAdendaByNumber(row, numero)?.fechaInicio || "—",
        },
        {
            key: `adenda_${numero}_fin`,
            header: `Adenda ${numeral} Fin`,
            xlsWidth: 15,
            xlsFormat: "date",
            xlsAlign: "center",
            xlsGroup: groupId,
            getValue: (row) => getAdendaByNumber(row, numero)?.fechaFin || "—",
        },
        {
            key: `adenda_${numero}_meses`,
            header: `Adenda ${numeral} Meses`,
            xlsWidth: 12,
            xlsFormat: "number",
            xlsAlign: "center",
            xlsGroup: groupId,
            getValue: (row) => {
                const meses = getAdendaByNumber(row, numero)?.meses;
                return meses !== null && meses !== undefined ? String(meses) : "—";
            },
        },
        {
            key: `adenda_${numero}_tipo`,
            header: `Adenda ${numeral} Tipo`,
            xlsWidth: 18,
            xlsWrapText: true,
            xlsGroup: groupId,
            getValue: (row) => getAdendaByNumber(row, numero)?.tipoModificacion || "—",
        },
    ];
}

export const PADRON_OFICIAL_COLUMNS: ExportColumn<DoctorandoReportRow>[] = [
    // 1. Identificación y demográficos
    {
        key: "numeroOrden",
        header: "N°",
        xlsWidth: 7,
        xlsAlign: "center",
        xlsFormat: "number",
        xlsGroup: "identificacion",
        getValue: (row, index) =>
            row.numeroOrden !== null && row.numeroOrden !== undefined
                ? String(row.numeroOrden)
                : String(index + 1),
    },
    {
        key: "carpeta",
        header: "Carpeta",
        xlsWidth: 12,
        xlsAlign: "center",
        xlsFormat: "text",
        xlsGroup: "identificacion",
        getValue: (row) => row.carpeta || "—",
    },
    {
        key: "cedula",
        header: "Cédula",
        xlsWidth: 15,
        xlsAlign: "center",
        xlsFormat: "text",
        xlsGroup: "identificacion",
        getValue: (row) => row.cedula || "—",
    },
    {
        key: "apellidos",
        header: "Apellidos",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "identificacion",
        getValue: (row) => row.apellidos || "—",
    },
    {
        key: "nombres",
        header: "Nombres",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "identificacion",
        getValue: (row) => row.nombres || "—",
    },
    {
        key: "sexo",
        header: "Sexo",
        xlsWidth: 8,
        xlsAlign: "center",
        xlsGroup: "identificacion",
        getValue: (row) => row.sexo || "—",
    },
    {
        key: "fechaNacimiento",
        header: "Fecha de Nacimiento",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "identificacion",
        getValue: (row) => row.fechaNacimiento || "—",
    },
    {
        key: "correoInstitucional",
        header: "Correo Institucional",
        xlsWidth: 30,
        xlsGroup: "identificacion",
        getValue: (row) => row.correoInstitucional || "—",
    },
    {
        key: "telefono",
        header: "Teléfono",
        xlsWidth: 15,
        xlsAlign: "center",
        xlsFormat: "text",
        xlsGroup: "identificacion",
        getValue: (row) => row.telefono || "—",
    },
    {
        key: "estadoCuenta",
        header: "Estado Cuenta",
        xlsWidth: 15,
        xlsAlign: "center",
        xlsGroup: "identificacion",
        getValue: (row) => formatAccountStatus(row.estadoCuenta),
    },

    // 2. Formación Académica UCE
    {
        key: "facultad",
        header: "Facultad",
        xlsWidth: 28,
        xlsWrapText: true,
        xlsGroup: "academico_uce",
        getValue: (row) => row.facultad || "—",
    },
    {
        key: "carrera",
        header: "Carrera",
        xlsWidth: 26,
        xlsWrapText: true,
        xlsGroup: "academico_uce",
        getValue: (row) => row.carrera || "—",
    },
    {
        key: "tituloTercerNivel",
        header: "Título Tercer Nivel",
        xlsWidth: 30,
        xlsWrapText: true,
        xlsGroup: "academico_uce",
        getValue: (row) => row.tituloTercerNivel || "—",
    },
    {
        key: "tituloCuartoNivel",
        header: "Título Cuarto Nivel",
        xlsWidth: 30,
        xlsWrapText: true,
        xlsGroup: "academico_uce",
        getValue: (row) => row.tituloCuartoNivel || "—",
    },

    // 3. Programa Doctoral y Tesis
    {
        key: "paisDestino",
        header: "País Destino",
        xlsWidth: 16,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.paisDestino || "—",
    },
    {
        key: "institucionDestino",
        header: "Universidad Destino",
        xlsWidth: 34,
        xlsWrapText: true,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.institucionDestino || "—",
    },
    {
        key: "programaDoctoral",
        header: "Programa Doctoral",
        xlsWidth: 34,
        xlsWrapText: true,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.programaDoctoral || "—",
    },
    {
        key: "tituloAObtener",
        header: "Título a Obtener",
        xlsWidth: 30,
        xlsWrapText: true,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.tituloAObtener || "—",
    },
    {
        key: "tituloInvestigacion",
        header: "Tema de Tesis / Investigación",
        xlsWidth: 42,
        xlsWrapText: true,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.tituloInvestigacion || "—",
    },
    {
        key: "oficioRegistroProyecto",
        header: "Oficio Registro Proyecto",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "programa_tesis",
        getValue: (row) => row.oficioRegistroProyecto || "—",
    },
    {
        key: "fechaOficioRegistro",
        header: "Fecha Oficio Registro",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "programa_tesis",
        getValue: (row) => row.fechaOficioRegistro || "—",
    },

    // 4. Convenio y Financiamiento
    {
        key: "convenio",
        header: "Convenio",
        xlsWidth: 28,
        xlsWrapText: true,
        xlsGroup: "convenio_financiamiento",
        getValue: (row) => row.convenio || "—",
    },
    {
        key: "convenioFechaInicio",
        header: "Inicio Convenio",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "convenio_financiamiento",
        getValue: (row) => row.convenioFechaInicio || "—",
    },
    {
        key: "convenioFechaFin",
        header: "Fin Convenio",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "convenio_financiamiento",
        getValue: (row) => row.convenioFechaFin || "—",
    },
    {
        key: "tipoFinanciamiento",
        header: "Tipo Financiamiento",
        xlsWidth: 18,
        xlsAlign: "center",
        xlsGroup: "convenio_financiamiento",
        getValue: (row) => row.tipoFinanciamiento || "—",
    },
    {
        key: "tieneApoyoProyecto",
        header: "Apoyo Proyecto",
        xlsWidth: 14,
        xlsAlign: "center",
        xlsGroup: "convenio_financiamiento",
        getValue: (row) => (row.tieneApoyoProyecto ? "Sí" : "No"),
    },

    // 5. Contrato Inicial
    {
        key: "contratoInicio",
        header: "Inicio Contrato",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "contrato_inicial",
        getValue: (row) => row.contratoInicio || "—",
    },
    {
        key: "contratoFin",
        header: "Fin Contrato",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "contrato_inicial",
        getValue: (row) => row.contratoFin || "—",
    },
    {
        key: "contratoMeses",
        header: "Duración (Meses)",
        xlsWidth: 14,
        xlsFormat: "number",
        xlsAlign: "center",
        xlsGroup: "contrato_inicial",
        getValue: (row) =>
            row.contratoMeses !== null && row.contratoMeses !== undefined
                ? String(row.contratoMeses)
                : "—",
    },

    // 6. Adendas I–V
    ...ADENDA_NUMERALS.flatMap((numeral, idx) =>
        buildAdendaColumns(idx + 1, numeral)
    ),

    // 7. Estado y Observaciones
    {
        key: "estadoExpediente",
        header: "Estado Expediente",
        xlsWidth: 18,
        xlsAlign: "center",
        xlsGroup: "estado_observaciones",
        getValue: (row) => formatExpedienteStatus(row.estadoExpediente),
    },
    {
        key: "tieneAlertaLegal",
        header: "Alerta Legal",
        xlsWidth: 13,
        xlsAlign: "center",
        xlsGroup: "estado_observaciones",
        getValue: (row) => (row.tieneAlertaLegal ? "Sí" : "No"),
    },
    {
        key: "observaciones",
        header: "Observaciones",
        xlsWidth: 42,
        xlsWrapText: true,
        xlsGroup: "estado_observaciones",
        getValue: (row) => row.observaciones || "—",
    },
    {
        key: "historialInformes",
        header: "Historial de Informes",
        xlsWidth: 36,
        xlsWrapText: true,
        xlsGroup: "estado_observaciones",
        getValue: (row) => row.historialInformes || "—",
    },

    // 8. Devengamiento y SENESCYT
    {
        key: "estadoDevengamiento",
        header: "Estado Devengamiento",
        xlsWidth: 18,
        xlsAlign: "center",
        xlsGroup: "devengamiento",
        getValue: (row) => formatDevengamientoStatus(row.estadoDevengamiento),
    },
    {
        key: "devengamientoFechaInicio",
        header: "Inicio Devengamiento",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoFechaInicio || "—",
    },
    {
        key: "devengamientoTiempoTexto",
        header: "Tiempo Devengamiento",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoTiempoTexto || "—",
    },
    {
        key: "devengamientoFechaFinEstimada",
        header: "Fin Estimado Devengamiento",
        xlsWidth: 15,
        xlsFormat: "date",
        xlsAlign: "center",
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoFechaFinEstimada || "—",
    },
    {
        key: "devengamientoOficioNotificacion",
        header: "Oficio Notificación",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoOficioNotificacion || "—",
    },
    {
        key: "devengamientoOficioActaTerminacion",
        header: "Oficio Acta Terminación",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoOficioActaTerminacion || "—",
    },
    {
        key: "devengamientoOficioCierreProyecto",
        header: "Oficio Cierre Proyecto",
        xlsWidth: 24,
        xlsWrapText: true,
        xlsGroup: "devengamiento",
        getValue: (row) => row.devengamientoOficioCierreProyecto || "—",
    },
    {
        key: "registroSenescyt",
        header: "Registro SENESCYT",
        xlsWidth: 24,
        xlsFormat: "text",
        xlsAlign: "center",
        xlsGroup: "devengamiento",
        getValue: (row) => row.registroSenescyt || "—",
    },
];

/**
 * Genera el Libro Excel (.xlsx) Padrón Oficial UGD (espejo completo de la hoja VIGENTE)
 * con doble fila de encabezados agrupados por bloques temáticos e identidad UCE.
 */
export async function exportDoctorandosToPadronXlsx(
    rows: DoctorandoReportRow[],
    meta?: ReportExportMetadata
): Promise<string> {
    return exportRowsToXlsx(rows, PADRON_OFICIAL_COLUMNS, {
        filePrefix: "padron-oficial-doctorandos-ugd",
        sheetName: "VIGENTE",
        defaultTitle: "PADRÓN OFICIAL DE ESTUDIANTES DOCTORANDOS (VIGENTE) — UGD",
        emptyFilterLabel: "Sin filtros adicionales (Padrón completo)",
        meta,
        columnGroups: PADRON_COLUMN_GROUPS,
        freezeColumns: 5,
    });
}
