import type { Response } from "express";
import { prisma } from "../lib/prisma";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";

export type AccountStatus = "activo" | "inactivo" | "preregistrado";

export interface DoctorandoReportAdenda {
  numeroAdenda: number;
  fechaInicio: string | null;
  fechaFin: string | null;
  meses: number | null;
  tipoModificacion: string | null;
}

export interface DoctorandoReportItem {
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

/**
 * GET /api/reports/doctorandos
 * Retorna el padrón consolidado de doctorandos con su información demográfica,
 * académica, expediente principal (universidad/país destino, financiamiento, convenio)
 * y estado de devengamiento, optimizado para filtrado, agrupación y exportación.
 */
export async function getDoctorandosReport(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const doctorandos = await prisma.doctorando.findMany({
      include: {
        user: {
          select: {
            id: true,
            isActive: true,
          },
        },
        facultad: {
          select: {
            nombre: true,
            codigo: true,
          },
        },
        carrera: {
          select: {
            nombre: true,
          },
        },
        expedientes: {
          orderBy: {
            updatedAt: "desc",
          },
          include: {
            programaDoctoral: {
              include: {
                institucionDestino: {
                  select: {
                    nombre: true,
                    pais: true,
                  },
                },
              },
            },
            convenio: {
              select: {
                nombre: true,
                fechaInicio: true,
                fechaFin: true,
              },
            },
            adendas: {
              orderBy: {
                numeroAdenda: "asc",
              },
              select: {
                numeroAdenda: true,
                fechaInicio: true,
                fechaFin: true,
                meses: true,
                tipoModificacion: true,
              },
            },
            devengamiento: {
              select: {
                estado: true,
                fechaInicio: true,
                tiempoTexto: true,
                fechaFinEstimada: true,
                oficioNotificacion: true,
                oficioActaTerminacion: true,
                oficioCierreProyecto: true,
                registroSenescyt: true,
              },
            },
          },
        },
      },
      orderBy: [{ apellidos: "asc" }, { nombres: "asc" }],
    });

    const data: DoctorandoReportItem[] = doctorandos.map((d) => {
      const primaryExp = d.expedientes[0] ?? null;
      const profileId = d.user
        ? d.user.id
        : d.id.startsWith("doc_")
          ? d.id
          : `doc_${d.id}`;

      const estadoCuenta: AccountStatus = d.user
        ? d.user.isActive
          ? "activo"
          : "inactivo"
        : "preregistrado";

      const adendas: DoctorandoReportAdenda[] = (primaryExp?.adendas ?? []).map(
        (a) => ({
          numeroAdenda: a.numeroAdenda,
          fechaInicio: a.fechaInicio ? a.fechaInicio.toISOString() : null,
          fechaFin: a.fechaFin ? a.fechaFin.toISOString() : null,
          meses: a.meses ?? null,
          tipoModificacion: a.tipoModificacion ?? null,
        })
      );

      return {
        id: d.id,
        profileId,
        numeroOrden: d.numeroOrden ?? null,
        carpeta: d.carpeta ?? null,
        cedula: d.cedula,
        nombres: d.nombres,
        apellidos: d.apellidos,
        nombreCompleto: `${d.nombres} ${d.apellidos}`.trim(),
        sexo: d.sexo ?? null,
        fechaNacimiento: d.fechaNacimiento
          ? d.fechaNacimiento.toISOString()
          : null,
        correoInstitucional: d.correoInstitucional,
        telefono: d.telefono ?? null,
        estadoCuenta,
        facultad: d.facultad?.nombre ?? null,
        facultadCodigo: d.facultad?.codigo ?? null,
        carrera: d.carrera?.nombre ?? null,
        tituloTercerNivel: d.tituloTercerNivel ?? null,
        tituloCuartoNivel: d.tituloCuartoNivel ?? null,
        expedienteId: primaryExp?.id ?? null,
        totalExpedientes: d.expedientes.length,
        estadoExpediente: primaryExp?.estado ?? null,
        programaDoctoral: primaryExp?.programaDoctoral?.nombre ?? null,
        tituloAObtener: primaryExp?.programaDoctoral?.tituloAObtener ?? null,
        tituloInvestigacion: primaryExp?.tituloInvestigacion ?? null,
        oficioRegistroProyecto: primaryExp?.oficioRegistroProyecto ?? null,
        fechaOficioRegistro: primaryExp?.fechaOficioRegistro
          ? primaryExp.fechaOficioRegistro.toISOString()
          : null,
        institucionDestino:
          primaryExp?.programaDoctoral?.institucionDestino?.nombre ?? null,
        paisDestino:
          primaryExp?.programaDoctoral?.institucionDestino?.pais ?? null,
        convenio: primaryExp?.convenio?.nombre ?? null,
        convenioFechaInicio: primaryExp?.convenio?.fechaInicio
          ? primaryExp.convenio.fechaInicio.toISOString()
          : null,
        convenioFechaFin: primaryExp?.convenio?.fechaFin
          ? primaryExp.convenio.fechaFin.toISOString()
          : null,
        tipoFinanciamiento: primaryExp?.tipoFinanciamiento ?? null,
        tieneApoyoProyecto: primaryExp?.tieneApoyoProyecto ?? false,
        tieneAlertaLegal: primaryExp?.tieneAlertaLegal ?? false,
        contratoInicio: primaryExp?.contratoInicio
          ? primaryExp.contratoInicio.toISOString()
          : null,
        contratoFin: primaryExp?.contratoFin
          ? primaryExp.contratoFin.toISOString()
          : null,
        contratoMeses: primaryExp?.contratoMeses ?? null,
        observaciones: primaryExp?.observaciones ?? null,
        historialInformes: primaryExp?.historialInformes ?? null,
        adendas,
        estadoDevengamiento: primaryExp?.devengamiento?.estado ?? null,
        devengamientoFechaInicio: primaryExp?.devengamiento?.fechaInicio
          ? primaryExp.devengamiento.fechaInicio.toISOString()
          : null,
        devengamientoTiempoTexto:
          primaryExp?.devengamiento?.tiempoTexto ?? null,
        devengamientoFechaFinEstimada:
          primaryExp?.devengamiento?.fechaFinEstimada
            ? primaryExp.devengamiento.fechaFinEstimada.toISOString()
            : null,
        devengamientoOficioNotificacion:
          primaryExp?.devengamiento?.oficioNotificacion ?? null,
        devengamientoOficioActaTerminacion:
          primaryExp?.devengamiento?.oficioActaTerminacion ?? null,
        devengamientoOficioCierreProyecto:
          primaryExp?.devengamiento?.oficioCierreProyecto ?? null,
        registroSenescyt: primaryExp?.devengamiento?.registroSenescyt ?? null,
        createdAt: d.createdAt.toISOString(),
      };
    });

    res.json({
      generatedAt: new Date().toISOString(),
      total: data.length,
      data,
    });
  } catch (error) {
    console.error("Error al generar reporte de doctorandos:", error);
    res
      .status(500)
      .json({ error: "Error al consultar el reporte de doctorandos" });
  }
}
