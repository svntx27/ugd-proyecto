import { api } from "./api";

export type AccountStatus = "activo" | "inactivo" | "preregistrado";

export interface DoctorandoReportAdenda {
    numeroAdenda: number;
    fechaInicio: string | null;
    fechaFin: string | null;
    meses: number | null;
    tipoModificacion: string | null;
}

export interface DoctorandoReportRow {
    id: string;
    profileId: string;
    numeroOrden: number | null;
    carpeta: string | null;
    cedula: string;
    nombres: string;
    apellidos: string;
    nombreCompleto: string;
    sexo: string | null;
    fechaNacimiento: string | null;
    correoInstitucional: string;
    telefono: string | null;
    estadoCuenta: AccountStatus;
    facultad: string | null;
    facultadCodigo: string | null;
    carrera: string | null;
    tituloTercerNivel: string | null;
    tituloCuartoNivel: string | null;
    expedienteId: string | null;
    totalExpedientes: number;
    estadoExpediente: string | null;
    programaDoctoral: string | null;
    tituloAObtener: string | null;
    tituloInvestigacion: string | null;
    oficioRegistroProyecto: string | null;
    fechaOficioRegistro: string | null;
    institucionDestino: string | null;
    paisDestino: string | null;
    convenio: string | null;
    convenioFechaInicio: string | null;
    convenioFechaFin: string | null;
    tipoFinanciamiento: string | null;
    tieneApoyoProyecto: boolean;
    tieneAlertaLegal: boolean;
    contratoInicio: string | null;
    contratoFin: string | null;
    contratoMeses: number | null;
    observaciones: string | null;
    historialInformes: string | null;
    adendas: DoctorandoReportAdenda[];
    estadoDevengamiento: string | null;
    devengamientoFechaInicio: string | null;
    devengamientoTiempoTexto: string | null;
    devengamientoFechaFinEstimada: string | null;
    devengamientoOficioNotificacion: string | null;
    devengamientoOficioActaTerminacion: string | null;
    devengamientoOficioCierreProyecto: string | null;
    registroSenescyt: string | null;
    createdAt: string;
}

export interface DoctorandosReportResponse {
    generatedAt: string;
    total: number;
    data: DoctorandoReportRow[];
}

export const EXPEDIENTE_STATUS_LABELS: Record<string, string> = {
    EN_ESTUDIOS: "En estudios",
    GRADUADO: "Graduado",
    EN_DEVENGAMIENTO: "En devengamiento",
    DEVENGADO: "Devengado",
    EN_COBRO: "En cobro",
    DESTITUIDO: "Destituido",
    RENUNCIA: "Renuncia",
    SUSPENDIDO: "Suspendido",
};

export const DEVENGAMIENTO_STATUS_LABELS: Record<string, string> = {
    PENDIENTE: "Pendiente",
    EN_CURSO: "En curso",
    FINALIZADO: "Finalizado",
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
    activo: "Activo",
    inactivo: "Inhabilitado",
    preregistrado: "Pre-registrado",
};

export function formatExpedienteStatus(status?: string | null): string {
    if (!status) return "Sin expediente";
    return EXPEDIENTE_STATUS_LABELS[status] || status.replace(/_/g, " ");
}

export function formatDevengamientoStatus(status?: string | null): string {
    if (!status) return "Sin devengamiento";
    return DEVENGAMIENTO_STATUS_LABELS[status] || status.replace(/_/g, " ");
}

export function formatAccountStatus(status: AccountStatus): string {
    return ACCOUNT_STATUS_LABELS[status] || status;
}

class ReportServiceFacade {
    async getDoctorandosReport(): Promise<DoctorandosReportResponse> {
        return api.get<DoctorandosReportResponse>("/reports/doctorandos");
    }
}

export const ReportService = new ReportServiceFacade();
