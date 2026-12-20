import { apiClient } from "@/src/lib/api-client";
import {
  AnioEscolar,
  AsignacionDocenteMateria,
  AsignacionPortalDocente,
  Asistencia,
  ActividadEvaluacion,
  ActividadEvaluacionResponse,
  CalificacionCompetenciaRegistro,
  Calificacion,
  CatalogoCompetenciasSeccion,
  ChatConversacionConRelaciones,
  ChatMensajeConUsuario,
  Competencia,
  CompetenciaConsolidado,
  CompetenciaPayload,
  CompetenciaSeccion,
  CategoriaLibro,
  DashboardStats,
  Docente,
  EjemplarLibroBiblioteca,
  Estudiante,
  EstudiantePrestamoDisponible,
  EstudiantePortalDocente,
  EstadisticasCalificaciones,
  EstadisticasMatricula,
  Grado,
  Horario,
  HorarioPortalHijo,
  BloqueHorarioPortalHijo,
  Institucion,
  KardexData,
  KardexEstudianteResumen,
  LibroNotasCurso,
  LibroBiblioteca,
  Materia,
  Matricula,
  Nivel,
  Notificacion,
  Padre,
  PadrePortalDocente,
  PeriodoAcademico,
  PersonaSinUsuario,
  PortalHijo,
  Permiso,
  PersonalAdministrativo,
  PrestamoBiblioteca,
  RegistroCalificacionCompetencia,
  ResultadoEvaluacionPonderada,
  Role,
  RoleOption,
  Seccion,
  Turno,
  User,
  VacanteSeccion,
} from "@/src/types/models";

// Generic CRUD service
type CrudMutationResponse<T> = T & { message?: string };
type RespuestaPaginada<T> = {
  data: T[];
  current_page?: number;
  last_page?: number;
  total?: number;
};

class CrudService<T> {
  constructor(private endpoint: string) {}

  async getAll(params?: {
    page?: number;
    per_page?: number;
    all?: boolean;
    filtros?: Record<string, string | number | boolean>;
  }): Promise<
    | T[]
    | {
        data: T[];
        current_page: number;
        last_page: number;
        total: number;
        per_page?: number;
      }
  > {
    const queryParams: Record<string, string> = {};

    if (params?.all) {
      queryParams.all = "true";
    } else {
      if (params?.page) queryParams.page = String(params.page);
      if (params?.per_page) queryParams.per_page = String(params.per_page);
    }

    Object.entries(params?.filtros ?? {}).forEach(([clave, valor]) => {
      queryParams[clave] = String(valor);
    });

    const response = await apiClient.get<
      | T[]
      | {
          data: T[];
          current_page?: number;
          last_page?: number;
          total?: number;
        }
    >(this.endpoint, { params: queryParams });

    // Handle paginated response
    if (
      response &&
      typeof response === "object" &&
      "data" in response &&
      "current_page" in response
    ) {
      return response as {
        data: T[];
        current_page: number;
        last_page: number;
        total: number;
        per_page?: number;
      };
    }

    // Handle multiple formats: direct array or wrapped in data
    if (Array.isArray(response)) {
      return response;
    }

    // Handle standard pagination { data: [...] }
    if ("data" in response && Array.isArray(response.data)) {
      return response.data;
    }

    return [];
  }

  async getById(id: number): Promise<T> {
    const response = await apiClient.get<T | { data: T }>(
      `${this.endpoint}/${id}`,
    );
    // Handle both formats: direct object or wrapped in { data: {...} }
    return response && typeof response === "object" && "data" in response
      ? response.data
      : (response as T);
  }

  /**
   * Normaliza respuestas que pueden venir en múltiples formatos
   * Extraído para evitar duplicación entre create() y update()
   */
  private normalizeResponse(response: unknown): CrudMutationResponse<T> {
    if (response && typeof response === "object") {
      // Format: { data: {...} }
      if ("data" in response && typeof response.data === "object") {
        return response.data as CrudMutationResponse<T>;
      }
      // Format: { estudiante: {...} }, { docente: {...} }, etc.
      if (
        "estudiante" in response ||
        "docente" in response ||
        "padre" in response
      ) {
        return response as CrudMutationResponse<T>;
      }
      // Format: { message: '...', [key]: {...} }
      if ("message" in response) {
        return response as CrudMutationResponse<T>;
      }
    }
    return response as CrudMutationResponse<T>;
  }

  async create(data: Partial<T>): Promise<CrudMutationResponse<T>> {
    const response = await apiClient.post<unknown>(this.endpoint, data);
    return this.normalizeResponse(response);
  }

  async update(id: number, data: Partial<T>): Promise<CrudMutationResponse<T>> {
    const response = await apiClient.put<unknown>(`${this.endpoint}/${id}`, data);
    return this.normalizeResponse(response);
  }

  async delete(id: number): Promise<void> {
    await apiClient.delete(`${this.endpoint}/${id}`);
  }
}

// Services
export const estudianteService = new CrudService<Estudiante>("/estudiantes");
export const docenteService = new CrudService<Docente>("/docentes");

// Padre Service with extra methods
class PadreServiceExtended extends CrudService<Padre> {
  async asociarEstudiante(
    padreId: number,
    estudianteId: number,
    parentesco: string,
  ): Promise<{ message: string; padre: Padre }> {
    return await apiClient.post(`/padres/${padreId}/asociar-estudiante`, {
      estudiante_id: estudianteId,
      parentesco,
    });
  }

  async desasociarEstudiante(
    padreId: number,
    estudianteId: number,
  ): Promise<{ message: string }> {
    return await apiClient.delete(
      `/padres/${padreId}/desasociar-estudiante/${estudianteId}`,
    );
  }

  async getEstudiantesDisponibles(padreId: number): Promise<Estudiante[]> {
    return await apiClient.get(`/padres/${padreId}/estudiantes-disponibles`);
  }
}

export const padreService = new PadreServiceExtended("/padres");
export const gradoService = new CrudService<Grado>("/grados");
export const seccionService = new CrudService<Seccion>("/secciones");
export const materiaService = new CrudService<Materia>("/materias");

export const materiaEstadoService = {
  cambiar: async (
    id: number,
    activo: boolean,
  ): Promise<{ message: string; materia: Materia }> =>
    await apiClient.put(`/materias/${id}/estado`, { activo }),
};
export const periodoService = new CrudService<PeriodoAcademico>("/periodos");
class PeriodoAcademicoServiceExtended extends CrudService<PeriodoAcademico> {
  async activar(
    id: number,
  ): Promise<{ message: string; periodo: PeriodoAcademico }> {
    return await apiClient.post(`/periodos/${id}/activar`, {});
  }

  async generarAnio(
    anio: number,
  ): Promise<{ message: string; periodos: PeriodoAcademico[] }> {
    return await apiClient.post("/periodos/generar-anio", { anio });
  }
}

export const periodoAcademicoService = new PeriodoAcademicoServiceExtended(
  "/periodos",
);
export const asignacionService = new CrudService<AsignacionDocenteMateria>(
  "/asignaciones",
);

export interface CursoAsignadoAnual {
  id: string;
  docente_id: number;
  docente: string;
  materia_id: number;
  materia: string;
  seccion_id: number;
  seccion: string;
  grado: string;
  capacidad: number;
  ocupadas: number;
  bloques_horario: number;
  anio: number;
  bimestres: number;
  bimestres_del_anio: number;
  es_tutor: boolean;
}

export const asignacionAnualService = {
  listar: async (
    anio: number,
  ): Promise<{
    anio: number;
    bimestres_del_anio: number;
    cursos: CursoAsignadoAnual[];
  }> => {
    return await apiClient.get(`/asignaciones/anual?anio=${anio}`);
  },

  asignar: async (datos: {
    docente_id: number;
    materia_id: number;
    seccion_id: number;
    anio: number;
    es_tutor?: boolean;
  }): Promise<{ message: string; creados: number; existentes: number }> => {
    return await apiClient.post("/asignaciones/anual", datos);
  },

  quitar: async (datos: {
    docente_id: number;
    materia_id: number;
    seccion_id: number;
    anio: number;
  }): Promise<{ message: string; eliminadas: number }> => {
    const parametros = new URLSearchParams({
      docente_id: String(datos.docente_id),
      materia_id: String(datos.materia_id),
      seccion_id: String(datos.seccion_id),
      anio: String(datos.anio),
    });

    return await apiClient.delete(
      `/asignaciones/anual?${parametros.toString()}`,
    );
  },
};
export const horarioService = new CrudService<Horario>("/horarios");
export const asistenciaService = new CrudService<Asistencia>("/asistencias");

export const asistenciaJustificacionService = {
  justificar: async (id: number, justificada: boolean, motivo?: string) => {
    return await apiClient.put<{ message: string; asistencia: Asistencia }>(
      `/asistencias/${id}/justificar`,
      {
      justificada,
      motivo: motivo ?? null,
      },
    );
  },
};

class MatriculaServiceExtended {
  async listar(filtros: {
    anio_escolar_id?: number;
    seccion_id?: number;
    grado_id?: number;
    estado?: string;
    buscar?: string;
    page?: number;
    per_page?: number;
  }): Promise<{
    data: Matricula[];
    total: number;
    current_page: number;
    last_page: number;
  }> {
    const parametros = new URLSearchParams();

    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== "") {
        parametros.append(clave, String(valor));
      }
    });

    const consulta = parametros.toString();

    return await apiClient.get(
      consulta ? `/matriculas?${consulta}` : "/matriculas",
    );
  }

  async matricular(datos: {
    estudiante_id: number;
    anio_escolar_id: number;
    seccion_id: number;
    tipo?: string;
    observacion?: string;
  }): Promise<{ message: string; matricula: Matricula }> {
    return await apiClient.post("/matriculas", datos);
  }

  async registroCompleto(datos: {
    dni: string;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    fecha_nacimiento: string;
    anio_escolar_id: number;
    seccion_id: number;
    tipo?: string;
    observacion?: string;
    telefono?: string;
    direccion?: string;
    apoderado?: {
      dni: string;
      nombres?: string;
      apellido_paterno?: string;
      apellido_materno?: string;
      telefono?: string;
      tipo?: "padre" | "madre" | "apoderado";
      es_contacto_principal?: boolean;
    };
  }): Promise<{
    message: string;
    persona_creada: boolean;
    matricula: Matricula;
    estudiante: Estudiante;
  }> {
    return await apiClient.post("/matriculas/registro-completo", datos);
  }

  async actualizar(
    id: number,
    datos: {
      seccion_id?: number;
      estado?: string;
      tipo?: string;
      observacion?: string;
    },
  ): Promise<{ message: string; matricula: Matricula }> {
    return await apiClient.put(`/matriculas/${id}`, datos);
  }

  async estudiantesSinMatricula(
    anioEscolarId: number,
    buscar?: string,
  ): Promise<Estudiante[]> {
    const parametros = new URLSearchParams({
      anio_escolar_id: String(anioEscolarId),
    });

    if (buscar) {
      parametros.append("buscar", buscar);
    }

    return await apiClient.get(
      `/matriculas/estudiantes-sin-matricula?${parametros.toString()}`,
    );
  }

  async vacantes(
    anioEscolarId: number,
    gradoId?: number,
  ): Promise<{
    anio_escolar_id: number;
    anio: number;
    secciones: VacanteSeccion[];
    totales: { capacidad: number; ocupadas: number; disponibles: number };
  }> {
    const parametros = new URLSearchParams({
      anio_escolar_id: String(anioEscolarId),
    });

    if (gradoId) {
      parametros.append("grado_id", String(gradoId));
    }

    return await apiClient.get(`/matriculas/vacantes?${parametros.toString()}`);
  }

  async estadisticas(anioEscolarId?: number): Promise<EstadisticasMatricula> {
    const consulta = anioEscolarId ? `?anio_escolar_id=${anioEscolarId}` : "";

    return await apiClient.get(`/matriculas/estadisticas${consulta}`);
  }
}

export const matriculaService = new MatriculaServiceExtended();

export const anioEscolarService = {
  listar: async (): Promise<AnioEscolar[]> => {
    const respuesta = await apiClient.get<
      AnioEscolar[] | { data: AnioEscolar[] }
    >("/anios-escolares");

    return Array.isArray(respuesta) ? respuesta : respuesta.data;
  },

  crear: async (
    anio: number,
  ): Promise<{ message: string; anio_escolar: AnioEscolar }> => {
    return await apiClient.post("/anios-escolares", { anio });
  },
};

export interface ResumenGestionEducativa {
  total: number;
  ultimo_anio: number;
  abierto: number | null;
  abierto_id: number | null;
  matriculados: number;
  periodos: number;
}

export interface RespuestaGestionEducativa {
  data: AnioEscolar[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  resumen: ResumenGestionEducativa;
}

interface DatosAnioEscolar {
  anio: number;
  fecha_inicio: string;
  fecha_fin: string;
}

export const gestionEducativaService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaGestionEducativa> => {
    return await apiClient.get<RespuestaGestionEducativa>("/gestion-educativa", {
      params,
    });
  },

  crear: async (
    datos: DatosAnioEscolar,
  ): Promise<{ message: string; anio_escolar: AnioEscolar }> => {
    return await apiClient.post("/gestion-educativa", datos);
  },

  actualizar: async (
    id: number,
    datos: DatosAnioEscolar,
  ): Promise<{ message: string; anio_escolar: AnioEscolar }> => {
    return await apiClient.put(`/gestion-educativa/${id}`, datos);
  },

  cambiarEstado: async (
    id: number,
    estado: AnioEscolar["estado"],
  ): Promise<{
    message: string;
    anio_escolar: AnioEscolar;
    cerrados: number[];
  }> => {
    return await apiClient.post(`/gestion-educativa/${id}/estado`, { estado });
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/gestion-educativa/${id}`);
  },

  exportarExcel: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/gestion-educativa/export/excel", {
      responseType: "blob",
    });
  },

  exportarPdf: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/gestion-educativa/export/pdf", {
      responseType: "blob",
    });
  },
};

export interface ResumenInstituciones {
  total: number;
  activas: number;
  inactivas: number;
  principal: string | null;
  principal_id: number | null;
}

export interface RespuestaInstituciones {
  data: Institucion[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  resumen: ResumenInstituciones;
}

export interface DatosInstitucion {
  nombre: string;
  siglas?: string | null;
  codigo_modular?: string | null;
  ruc?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  web?: string | null;
  director?: string | null;
  nivel?: string | null;
  estado?: "activo" | "inactivo";
  es_principal?: boolean;
}

export const institucionService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaInstituciones> => {
    return await apiClient.get<RespuestaInstituciones>("/instituciones", {
      params,
    });
  },

  crear: async (
    datos: DatosInstitucion,
  ): Promise<{ message: string; institucion: Institucion }> => {
    return await apiClient.post("/instituciones", datos);
  },

  actualizar: async (
    id: number,
    datos: DatosInstitucion,
  ): Promise<{ message: string; institucion: Institucion }> => {
    return await apiClient.put(`/instituciones/${id}`, datos);
  },

  marcarPrincipal: async (
    id: number,
  ): Promise<{ message: string; institucion: Institucion }> => {
    return await apiClient.post(`/instituciones/${id}/principal`);
  },

  cambiarEstado: async (
    id: number,
    estado: Institucion["estado"],
  ): Promise<{ message: string; institucion: Institucion }> => {
    return await apiClient.post(`/instituciones/${id}/estado`, { estado });
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/instituciones/${id}`);
  },

  exportarExcel: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/instituciones/export/excel", {
      responseType: "blob",
    });
  },

  exportarPdf: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/instituciones/export/pdf", {
      responseType: "blob",
    });
  },
};

export interface ResumenCatalogo {
  total: number;
  activos: number;
  inactivos: number;
}

export interface RespuestaNiveles {
  data: Nivel[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  resumen: ResumenCatalogo;
}

export interface RespuestaTurnos {
  data: Turno[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  resumen: ResumenCatalogo;
}

export interface DatosCatalogo {
  nombre: string;
  orden?: number;
  estado?: "activo" | "inactivo";
}

export const nivelService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaNiveles> => {
    return await apiClient.get<RespuestaNiveles>("/niveles", { params });
  },

  crear: async (
    datos: DatosCatalogo,
  ): Promise<{ message: string; nivel: Nivel }> => {
    return await apiClient.post("/niveles", datos);
  },

  actualizar: async (
    id: number,
    datos: DatosCatalogo,
  ): Promise<{ message: string; nivel: Nivel }> => {
    return await apiClient.put(`/niveles/${id}`, datos);
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/niveles/${id}`);
  },
};

export const turnoService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaTurnos> => {
    return await apiClient.get<RespuestaTurnos>("/turnos", { params });
  },

  crear: async (
    datos: DatosCatalogo,
  ): Promise<{ message: string; turno: Turno }> => {
    return await apiClient.post("/turnos", datos);
  },

  actualizar: async (
    id: number,
    datos: DatosCatalogo,
  ): Promise<{ message: string; turno: Turno }> => {
    return await apiClient.put(`/turnos/${id}`, datos);
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/turnos/${id}`);
  },
};

export const nivelesTurnosService = {
  exportarExcel: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/niveles-turnos/export/excel", {
      responseType: "blob",
    });
  },

  exportarPdf: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/niveles-turnos/export/pdf", {
      responseType: "blob",
    });
  },
};

export interface RespuestaKardex {
  data: KardexEstudianteResumen[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export const kardexService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
      grado_id?: number;
      seccion_id?: number;
    } = {},
  ): Promise<RespuestaKardex> => {
    return await apiClient.get<RespuestaKardex>("/kardex", { params });
  },

  obtener: async (estudianteId: number): Promise<KardexData> => {
    return await apiClient.get<KardexData>(`/kardex/${estudianteId}`);
  },

  exportarPdf: async (estudianteId: number): Promise<Blob> => {
    return await apiClient.get<Blob>(
      `/kardex/${estudianteId}/export/pdf`,
      { responseType: "blob" },
    );
  },

  exportarExcel: async (estudianteId: number): Promise<Blob> => {
    return await apiClient.get<Blob>(
      `/kardex/${estudianteId}/export/excel`,
      { responseType: "blob" },
    );
  },
};

export interface DatosRole {
  nombre: string;
  etiqueta: string;
  descripcion?: string | null;
  estado?: "activo" | "inactivo";
}

export interface RespuestaRoles {
  data: Role[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface RespuestaPermisos {
  data: Permiso[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  modulos: string[];
  acciones: Permiso["accion"][];
}

export interface PermisosDelRole {
  role: Role;
  permisos: Permiso[];
  asignados: number[];
}

export const roleService = {
  opciones: async (): Promise<RoleOption[]> => {
    const response = await apiClient.get<{ data: RoleOption[] }>("/roles/opciones");
    return response.data;
  },

  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaRoles> => {
    return await apiClient.get<RespuestaRoles>("/roles", { params });
  },

  crear: async (
    datos: DatosRole,
  ): Promise<{ message: string; role: Role }> => {
    return await apiClient.post("/roles", datos);
  },

  actualizar: async (
    id: number,
    datos: Partial<DatosRole>,
  ): Promise<{ message: string; role: Role }> => {
    return await apiClient.put(`/roles/${id}`, datos);
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/roles/${id}`);
  },

  obtenerPermisos: async (id: number): Promise<PermisosDelRole> => {
    return await apiClient.get<PermisosDelRole>(`/roles/${id}/permisos`);
  },

  actualizarPermisos: async (
    id: number,
    permiso_ids: number[],
  ): Promise<{ message: string; asignados: number[] }> => {
    return await apiClient.put(`/roles/${id}/permisos`, { permiso_ids });
  },
};

export interface DatosPermiso {
  modulo: string;
  accion: Permiso["accion"];
  etiqueta: string;
  descripcion?: string | null;
}

export const permisoService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      modulo?: string;
    } = {},
  ): Promise<RespuestaPermisos> => {
    return await apiClient.get<RespuestaPermisos>("/permisos", { params });
  },

  crear: async (
    datos: DatosPermiso,
  ): Promise<{ message: string; permiso: Permiso }> => {
    return await apiClient.post("/permisos", datos);
  },

  actualizar: async (
    id: number,
    datos: Partial<DatosPermiso>,
  ): Promise<{ message: string; permiso: Permiso }> => {
    return await apiClient.put(`/permisos/${id}`, datos);
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/permisos/${id}`);
  },
};

export interface DatosPersonalAdministrativo {
  nombres: string;
  apellido_paterno: string;
  apellido_materno?: string | null;
  dni: string;
  email?: string | null;
  telefono?: string | null;
  cargo: string;
  area?: string | null;
  fecha_ingreso?: string | null;
  estado?: PersonalAdministrativo["estado"];
  crear_usuario?: boolean;
  password?: string;
}

export interface ResumenPersonalAdministrativo {
  total: number;
  activos: number;
  inactivos: number;
  con_usuario: number;
}

export interface RespuestaPersonalAdministrativo {
  data: PersonalAdministrativo[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  resumen: ResumenPersonalAdministrativo;
}

export const personalAdministrativoService = {
  listar: async (
    params: {
      page?: number;
      per_page?: number;
      buscar?: string;
      estado?: string;
    } = {},
  ): Promise<RespuestaPersonalAdministrativo> => {
    return await apiClient.get<RespuestaPersonalAdministrativo>(
      "/personal-administrativo",
      { params },
    );
  },

  crear: async (
    datos: DatosPersonalAdministrativo,
  ): Promise<{ message: string; personal: PersonalAdministrativo }> => {
    return await apiClient.post("/personal-administrativo", datos);
  },

  actualizar: async (
    id: number,
    datos: Partial<DatosPersonalAdministrativo>,
  ): Promise<{ message: string; personal: PersonalAdministrativo }> => {
    return await apiClient.put(`/personal-administrativo/${id}`, datos);
  },

  cambiarEstado: async (
    id: number,
    estado: PersonalAdministrativo["estado"],
  ): Promise<{ message: string; personal: PersonalAdministrativo }> => {
    return await apiClient.post(`/personal-administrativo/${id}/estado`, {
      estado,
    });
  },

  eliminar: async (id: number): Promise<{ message: string }> => {
    return await apiClient.delete(`/personal-administrativo/${id}`);
  },

  exportarExcel: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/personal-administrativo/export/excel", {
      responseType: "blob",
    });
  },

  exportarPdf: async (): Promise<Blob> => {
    return await apiClient.get<Blob>("/personal-administrativo/export/pdf", {
      responseType: "blob",
    });
  },
};

// Calificacion Service with extra methods
class CalificacionServiceExtended extends CrudService<Calificacion> {
  async estadisticasAvanzadas(
    periodo_id?: number,
  ): Promise<EstadisticasCalificaciones> {
    const params = periodo_id ? `?periodo_academico_id=${periodo_id}` : "";
    return await apiClient.get<EstadisticasCalificaciones>(
      `/calificaciones/estadisticas-avanzadas${params}`,
    );
  }

  async buscar(params: {
    page?: number;
    per_page?: number;
    buscar?: string;
    materia_id?: number;
    periodo_academico_id?: number;
    todos?: boolean;
  }): Promise<{
    data: Calificacion[];
    current_page: number;
    last_page: number;
    total: number;
  }> {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.per_page) query.set("per_page", String(params.per_page));
    if (params.buscar) query.set("buscar", params.buscar);
    if (params.materia_id) query.set("materia_id", String(params.materia_id));
    if (params.periodo_academico_id)
      query.set("periodo_academico_id", String(params.periodo_academico_id));
    if (params.todos) query.set("todos", "1");

    return await apiClient.get(`/calificaciones?${query.toString()}`);
  }
}

export const calificacionService = new CalificacionServiceExtended(
  "/calificaciones",
);

// Competencias del Currículo Nacional
export const competenciaService = {
  getAll: async (params?: {
    materia_id?: number;
    ciclo?: string;
    activo?: boolean;
    buscar?: string;
    all?: boolean;
    per_page?: number;
  }): Promise<Competencia[] | RespuestaPaginada<Competencia>> => {
    const query = new URLSearchParams();
    if (params?.materia_id) query.set("materia_id", String(params.materia_id));
    if (params?.ciclo) query.set("ciclo", params.ciclo);
    if (params?.activo !== undefined)
      query.set("activo", String(params.activo));
    if (params?.buscar) query.set("buscar", params.buscar);
    if (params?.all) query.set("all", "1");
    if (params?.per_page) query.set("per_page", String(params.per_page));

    return await apiClient.get<
      Competencia[] | RespuestaPaginada<Competencia>
    >(`/competencias?${query.toString()}`);
  },

  porCurso: async (
    seccion_id: number,
    materia_id: number,
  ): Promise<CompetenciaSeccion> =>
    await apiClient.get<CompetenciaSeccion>(
      `/competencias/por-curso?seccion_id=${seccion_id}&materia_id=${materia_id}`,
    ),

  catalogoSeccion: async (
    seccion_id: number,
  ): Promise<CatalogoCompetenciasSeccion> =>
    await apiClient.get<CatalogoCompetenciasSeccion>(
      `/competencias/catalogo-seccion/${seccion_id}`,
    ),

  create: async (
    datos: CompetenciaPayload,
  ): Promise<{ message: string; competencia: Competencia }> =>
    await apiClient.post("/competencias", datos),

  update: async (
    id: number,
    datos: Partial<CompetenciaPayload>,
  ): Promise<{ message: string; competencia: Competencia }> =>
    await apiClient.put(`/competencias/${id}`, datos),

  delete: async (id: number): Promise<{ message: string }> =>
    await apiClient.delete(`/competencias/${id}`),
};

export const calificacionCompetenciaService = {
  listar: async (params?: {
    estudiante_id?: number;
    materia_id?: number;
    competencia_id?: number;
    periodo_academico_id?: number;
    per_page?: number;
  }): Promise<RespuestaPaginada<CalificacionCompetenciaRegistro>> => {
    const query = new URLSearchParams();
    if (params?.estudiante_id)
      query.set("estudiante_id", String(params.estudiante_id));
    if (params?.materia_id) query.set("materia_id", String(params.materia_id));
    if (params?.competencia_id)
      query.set("competencia_id", String(params.competencia_id));
    if (params?.periodo_academico_id)
      query.set("periodo_academico_id", String(params.periodo_academico_id));
    if (params?.per_page) query.set("per_page", String(params.per_page));

    return await apiClient.get<
      RespuestaPaginada<CalificacionCompetenciaRegistro>
    >(
      `/calificaciones-competencias?${query.toString()}`,
    );
  },

  consolidado: async (
    estudiante_id: number,
    periodo_academico_id: number,
  ): Promise<CompetenciaConsolidado> =>
    await apiClient.get<CompetenciaConsolidado>(
      `/calificaciones-competencias/consolidado/${estudiante_id}/${periodo_academico_id}`,
    ),

  guardar: async (datos: {
    estudiante_id: number;
    competencia_id: number;
    periodo_academico_id: number;
    escala: "literal" | "numerica";
    nivel?: string | null;
    nota?: number | null;
    conclusion_descriptiva?: string | null;
  }): Promise<{ message: string; calificacion: CalificacionCompetenciaRegistro }> =>
    await apiClient.post("/calificaciones-competencias", datos),

  guardarLote: async (datos: {
    periodo_academico_id: number;
    escala: "literal" | "numerica";
    registros: RegistroCalificacionCompetencia[];
  }): Promise<{ message: string; guardados: number }> =>
    await apiClient.post("/calificaciones-competencias/lote", datos),
};

// Evidencias de evaluación (exámenes, tareas, prácticas) y sus notas
export const actividadEvaluacionService = {
  listar: async (
    competencia_id: number,
    periodo_academico_id: number,
    seccion_id?: number,
  ): Promise<ActividadEvaluacionResponse> => {
    const query = new URLSearchParams({
      competencia_id: String(competencia_id),
      periodo_academico_id: String(periodo_academico_id),
    });
    if (seccion_id) query.set("seccion_id", String(seccion_id));

    return await apiClient.get<ActividadEvaluacionResponse>(
      `/actividades-evaluacion?${query.toString()}`,
    );
  },

  create: async (datos: {
    competencia_id: number;
    periodo_academico_id: number;
    nombre: string;
    tipo: string;
    peso: number;
    fecha?: string | null;
    orden?: number;
  }): Promise<{ message: string; actividad: ActividadEvaluacion }> =>
    await apiClient.post("/actividades-evaluacion", datos),

  update: async (id: number, datos: Partial<ActividadEvaluacion>): Promise<{
    message: string;
    actividad: ActividadEvaluacion;
  }> =>
    await apiClient.put(`/actividades-evaluacion/${id}`, datos),

  delete: async (id: number): Promise<{ message: string }> =>
    await apiClient.delete(`/actividades-evaluacion/${id}`),

  registrarNotas: async (
    id: number,
    registros: Array<{
      estudiante_id: number;
      nota: number | null;
      observacion?: string | null;
    }>,
  ): Promise<{ message: string; guardados: number }> =>
    await apiClient.post(`/actividades-evaluacion/${id}/notas`, { registros }),

  recalcular: async (datos: {
    competencia_id: number;
    periodo_academico_id: number;
  }): Promise<{ message: string; actualizados: number }> =>
    await apiClient.post("/actividades-evaluacion/recalcular", datos),

  resumen: async (params: {
    competencia_id: number;
    periodo_academico_id: number;
    estudiante_id: number;
  }): Promise<{
    estudiante: { id: number; nombre_completo: string };
    resultado: ResultadoEvaluacionPonderada | null;
  }> => {
    const query = new URLSearchParams({
      competencia_id: String(params.competencia_id),
      periodo_academico_id: String(params.periodo_academico_id),
      estudiante_id: String(params.estudiante_id),
    });

    return await apiClient.get<{
      estudiante: { id: number; nombre_completo: string };
      resultado: ResultadoEvaluacionPonderada | null;
    }>(
      `/actividades-evaluacion/resumen?${query.toString()}`,
    );
  },
};

// Libro de notas de un curso (estudiantes x competencias)
export const libroNotasService = {
  obtener: async (params: {
    seccion_id: number;
    materia_id: number;
    periodo_academico_id: number;
  }): Promise<LibroNotasCurso> => {
    const query = new URLSearchParams({
      seccion_id: String(params.seccion_id),
      materia_id: String(params.materia_id),
      periodo_academico_id: String(params.periodo_academico_id),
    });

    return await apiClient.get<LibroNotasCurso>(
      `/calificaciones-competencias/libro?${query.toString()}`,
    );
  },
};

// Sesiones de clase (asistencia por curso)
export interface SesionClaseItem {
  id: number;
  asignacion_docente_materia_id?: number;
  fecha: string;
  hora_inicio?: string | null;
  hora_fin?: string | null;
  tema?: string | null;
  observaciones?: string | null;
  estado?: string;
  registros?: number;
  asignacion?: {
    id: number;
    docente_id?: number;
    materia_id?: number;
    seccion_id?: number;
    periodo_academico_id?: number;
    materia?: { id: number; nombre: string };
    seccion?: {
      id: number;
      nombre: string;
      grado_id?: number;
      grado?: { id: number; nombre: string };
    };
    docente?: {
      id: number;
      nombres: string;
      apellido_paterno: string;
      apellido_materno: string;
    };
  };
}

export interface HojaAsistenciaSesion {
  sesion: SesionClaseItem;
  seccion?: { id?: number; nombre?: string };
  estudiantes: Array<{
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    dni: string;
    estado: string | null;
    minutos_tardanza?: number | null;
    justificacion?: string | null;
  }>;
}

export const sesionClaseService = {
  listar: async (params?: {
    asignacion_id?: number;
    materia_id?: number;
    seccion_id?: number;
    desde?: string;
    hasta?: string;
    per_page?: number;
  }): Promise<RespuestaPaginada<SesionClaseItem>> => {
    const query = new URLSearchParams();
    if (params?.asignacion_id)
      query.set("asignacion_id", String(params.asignacion_id));
    if (params?.materia_id) query.set("materia_id", String(params.materia_id));
    if (params?.seccion_id) query.set("seccion_id", String(params.seccion_id));
    if (params?.desde) query.set("desde", params.desde);
    if (params?.hasta) query.set("hasta", params.hasta);
    if (params?.per_page) query.set("per_page", String(params.per_page));

    return await apiClient.get(`/sesiones-clase?${query.toString()}`);
  },

  abrir: async (datos: {
    asignacion_id: number;
    fecha: string;
    hora_inicio?: string;
    hora_fin?: string;
    tema?: string;
    observaciones?: string;
  }): Promise<{ message: string; sesion: SesionClaseItem }> =>
    await apiClient.post("/sesiones-clase", datos),

  hoja: async (id: number): Promise<HojaAsistenciaSesion> =>
    await apiClient.get(`/sesiones-clase/${id}/hoja`),

  llamarLista: async (
    id: number,
    registros: Array<{
      estudiante_id: number;
      estado: string;
      minutos_tardanza?: number | null;
      justificacion?: string | null;
    }>,
  ): Promise<{
    message: string;
    resultado?: { creados?: number; actualizados?: number };
    resumen?: Record<string, number>;
  }> =>
    await apiClient.post(`/sesiones-clase/${id}/asistencias`, { registros }),

  anular: async (
    id: number,
  ): Promise<{ message: string; sesion?: SesionClaseItem }> =>
    await apiClient.put(`/sesiones-clase/${id}/anular`, {}),
};

// Biblioteca Services
export const categoriaLibroService = new CrudService<CategoriaLibro>(
  "/categorias-libros",
);
export const libroService = new CrudService<LibroBiblioteca>("/libros");
export const prestamoLibroService = {
  getAll: async (
    params?: { page?: number; per_page?: number },
  ): Promise<
    | PrestamoBiblioteca[]
    | {
        data: PrestamoBiblioteca[];
        current_page?: number;
        last_page?: number;
        total?: number;
      }
  > => {
    return await apiClient.get("/prestamos", { params });
  },
  estudiantesDisponibles: async (
    buscar = "",
  ): Promise<{ estudiantes: EstudiantePrestamoDisponible[] }> => {
    const consulta = new URLSearchParams();
    if (buscar.trim()) consulta.set("buscar", buscar.trim());

    return await apiClient.get<{ estudiantes: EstudiantePrestamoDisponible[] }>(
      `/prestamos/estudiantes?${consulta.toString()}`,
    );
  },
  ejemplaresDisponibles: async (
    libroId: number,
  ): Promise<{ ejemplares: EjemplarLibroBiblioteca[] }> => {
    return await apiClient.get<{ ejemplares: EjemplarLibroBiblioteca[] }>(
      `/prestamos/ejemplares?libro_id=${libroId}`,
    );
  },
  aprobar: (id: number) => apiClient.post(`/prestamos/${id}/aprobar`),
  rechazar: (id: number, motivo: string) =>
    apiClient.post(`/prestamos/${id}/rechazar`, { motivo }),
  reportes: () =>
    apiClient.get<{
      prestamos_activos: number;
      prestamos_devueltos: number;
      prestamos_vencidos: number;
    }>("/biblioteca/reportes"),
  create: async (
    data: Pick<PrestamoBiblioteca, "libro_id" | "user_id"> & {
      ejemplar_id?: number;
      fecha_devolucion: string;
    },
  ) => {
    return await apiClient.post("/prestamos", data);
  },
  devolver: async (id: number) => {
    return await apiClient.post(`/prestamos/${id}/devolver`, {});
  },
  misPrestamos: async () => {
    return await apiClient.get<PrestamoBiblioteca[]>("/mis-prestamos");
  },
};

// User Management Services
interface UserListResponse {
  data?: User[];
  users?: User[];
  current_page?: number;
  last_page?: number;
  total?: number;
  per_page?: number;
}

export const userManagementService = {
  getAll: async (
    params?: { page?: number; per_page?: number },
  ): Promise<User[] | UserListResponse> => {
    const response = await apiClient.get<User[] | UserListResponse>("/users", {
      params,
    });

    if (Array.isArray(response)) return response;

    // El backend ahora pagina; conservamos la metadata para la tabla.
    if (response.current_page !== undefined) {
      return response;
    }

    return response.users ?? response.data ?? [];
  },
  create: async (data: object) => {
    return await apiClient.post("/users", data);
  },
  update: async (id: number, data: object) => {
    return await apiClient.put(`/users/${id}`, data);
  },
  toggleActive: async (id: number) => {
    return await apiClient.post(`/users/${id}/toggle-active`, {});
  },
  restablecerPassword: async (id: number) => {
    return await apiClient.post<{
      message: string;
      password_temporal: string;
      usuario: {
        id: number;
        name: string;
        email: string;
        role?: string;
      };
    }>(`/users/${id}/restablecer-password`, {});
  },
  getPersonasSinUsuario: async (
    tipo: "estudiante" | "docente" | "padre",
  ): Promise<PersonaSinUsuario[]> => {
    const response = await apiClient.get<{ personas?: PersonaSinUsuario[] }>(
      `/personas-sin-usuario/${tipo}`,
    );
    return response.personas || [];
  },
  updateEstadoEstudiante: async (
    id: number,
    estado: "activo" | "suspendido" | "egresado",
  ) => {
    return await apiClient.put(`/estudiantes/${id}/estado`, { estado });
  },
};

// Elecciones Services
export interface PartidoEleccion {
  id: number;
  eleccion_id?: number;
  nombre: string;
  siglas?: string;
  color?: string;
  logo?: string | null;
}

export interface CandidatoEleccion {
  id: number;
  eleccion_id: number;
  nombre: string;
  partido_id?: number;
  partido?: PartidoEleccion;
  votos_count?: number;
}

export interface EleccionItem {
  id: number;
  titulo: string;
  fecha: string;
  estado?: string;
  fecha_inicio?: string;
  fecha_cierre?: string;
  resultados_publicados?: boolean;
  candidatos?: CandidatoEleccion[];
  partidos?: PartidoEleccion[];
  votos_count?: number;
}

export interface ResultadoEleccionResponse {
  eleccion?: EleccionItem;
  total_votos: number;
  resultados: Array<{
    candidato?: CandidatoEleccion;
    votos: number;
    porcentaje: number;
  }>;
}

export interface YaVoteResponse {
  ya_voto: boolean;
  puede_votar?: boolean;
  mensaje?: string;
  estado?: string;
  es_estudiante?: boolean;
}

export const eleccionService = {
  getAll: async () => {
    return await apiClient.get<EleccionItem[]>("/elecciones");
  },
  getById: async (id: number) => {
    return await apiClient.get<EleccionItem>(`/elecciones/${id}`);
  },
  create: async (data: Record<string, unknown>) => {
    return await apiClient.post("/elecciones", data);
  },
  update: async (id: number, data: Record<string, unknown>) => {
    return await apiClient.put(`/elecciones/${id}`, data);
  },
  delete: async (id: number) => {
    return await apiClient.delete(`/elecciones/${id}`);
  },
  getResultados: async (id: number) => {
    return await apiClient.get<ResultadoEleccionResponse>(
      `/elecciones/${id}/resultados`,
    );
  },
  yaVote: async (id: number) => {
    return await apiClient.get<YaVoteResponse>(`/elecciones/${id}/ya-vote`);
  },
  activar: async (id: number) => {
    return await apiClient.post(`/elecciones/${id}/activar`);
  },
  cerrar: async (id: number) => {
    return await apiClient.post(`/elecciones/${id}/cerrar`);
  },
  publicarResultados: async (id: number) => {
    return await apiClient.post(`/elecciones/${id}/publicar-resultados`);
  },
};

export const partidoService = {
  getAll: async (eleccion_id?: number) => {
    const query = eleccion_id ? `?eleccion_id=${eleccion_id}` : "";
    return await apiClient.get<PartidoEleccion[]>(`/partidos${query}`);
  },
  create: async (data: FormData) => {
    return await apiClient.post("/partidos", data);
  },
  update: async (id: number, data: FormData) => {
    return await apiClient.put(`/partidos/${id}`, data);
  },
  delete: async (id: number) => {
    return await apiClient.delete(`/partidos/${id}`);
  },
};

export const votoService = {
  votar: async (eleccion_id: number, candidato_id: number) => {
    return await apiClient.post("/votos", { eleccion_id, candidato_id });
  },
  misVotos: async () => {
    return await apiClient.get<Array<{ id: number; eleccion_id: number; candidato_id: number }>>("/mis-votos");
  },
};

// Portal Docente
export const docentePortalService = {
  misAsignaciones: async () => {
    return await apiClient.get<{ asignaciones: AsignacionPortalDocente[] }>(
      "/docente/mis-asignaciones",
    );
  },
  misEstudiantes: async () => {
    return await apiClient.get<{ estudiantes: EstudiantePortalDocente[] }>(
      "/docente/mis-estudiantes",
    );
  },
  misPadres: async () =>
    await apiClient.get<{ padres: PadrePortalDocente[] }>("/docente/mis-padres"),
  registrarAsistencia: async (data: Record<string, unknown>) => {
    return await apiClient.post("/docente/registrar-asistencia", data);
  },
  registrarCalificacion: async (data: Record<string, unknown>) => {
    return await apiClient.post("/docente/registrar-calificacion", data);
  },
  misCalificaciones: async (params?: Record<string, unknown>) => {
    return await apiClient.get<{ calificaciones?: Calificacion[] }>(
      "/docente/mis-calificaciones",
      { params },
    );
  },
  misAsistencias: async (params?: Record<string, unknown>) => {
    return await apiClient.get<{ asistencias?: Asistencia[] }>(
      "/docente/mis-asistencias",
      { params },
    );
  },
  listaSeccion: async (seccionId: number, materiaId: number, fecha: string) => {
    return await apiClient.get<{
      estudiantes?: Array<{
        id: number;
        nombres: string;
        apellido_paterno: string;
        apellido_materno: string;
        estado?: string | null;
        observaciones?: string | null;
      }>;
    }>(`/docente/lista-seccion/${seccionId}`, {
      params: { materia_id: materiaId, fecha },
    });
  },
  llamarLista: async (data: {
    materia_id: number;
    seccion_id: number;
    fecha: string;
    registros: Array<{
      estudiante_id: number;
      estado: string;
      observaciones?: string | null;
    }>;
  }) => {
    return await apiClient.post<{
      message?: string;
      resultado?: { creados?: number; actualizados?: number };
    }>("/docente/llamar-lista", data);
  },
};

export interface EstudianteClasesResponse {
  estudiante: {
    id: number;
    nombre_completo: string;
    seccion: string | null;
    ciclo: string;
  };
  periodo: { id: number; nombre: string; anio: number } | null;
  clases: Array<{
    materia_id: number;
    materia: string | null;
    docente: string | null;
    horario: Array<{
      dia: string;
      hora_inicio: string;
      hora_fin: string;
    }>;
    competencias: Array<{
      id: number;
      codigo: string;
      nombre: string;
      nivel: string | null;
      nota: number | null;
    }>;
  }>;
}

// Portal Estudiante
export interface EstudianteCalificacionesResponse {
  calificaciones: Calificacion[];
  promedio: number;
  pagination?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

export interface EstudianteAsistenciasResponse {
  asistencias: Asistencia[];
  estadisticas: {
    total: number;
    presentes: number;
    ausentes: number;
    porcentaje_asistencia: number;
  };
  pagination?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

export const estudiantePortalService = {
  misClases: async () =>
    await apiClient.get<EstudianteClasesResponse>("/estudiante/mis-clases"),
  misCalificaciones: async (params?: Record<string, unknown>) => {
    return await apiClient.get<EstudianteCalificacionesResponse>(
      "/estudiante/mis-calificaciones",
      { params },
    );
  },
  misAsistencias: async (params?: Record<string, unknown>) => {
    return await apiClient.get<EstudianteAsistenciasResponse>(
      "/estudiante/mis-asistencias",
      { params },
    );
  },
  miPerfil: async () => {
    return await apiClient.get<{ estudiante: Estudiante }>(
      "/estudiante/mi-perfil",
    );
  },
  miBoletin: async (periodo_id: number) => {
    return await apiClient.get<{
      estudiante_id: number;
      periodo_academico_id: string | number;
      calificaciones: Calificacion[];
      promedio: number;
      aprobado: boolean;
    }>(`/estudiante/mi-boletin/${periodo_id}`);
  },
};

// Portal Padre
export const padrePortalService = {
  misHijos: async (): Promise<{
    hijos: PortalHijo[];
    total_hijos: number;
  }> => await apiClient.get("/padre/mis-hijos"),
  calificacionesHijos: async (params?: Record<string, unknown>) => {
    return await apiClient.get<{
      hijos: Array<
        PortalHijo & {
          calificaciones: Array<{
            id: number;
            nota: number;
            materia: { id: number; nombre: string };
            periodo: { id: number; nombre: string };
          }>;
        }
      >;
      total_hijos: number;
    }>("/padre/calificaciones-hijos", { params });
  },
  asistenciasHijo: async (hijo_id: number, params?: Record<string, unknown>) => {
    return await apiClient.get<{
      hijo: Estudiante;
      asistencias: Asistencia[];
      estadisticas: {
        total: number;
        presentes: number;
        ausentes: number;
        porcentaje_asistencia: number;
      };
    }>(`/padre/asistencias-hijo/${hijo_id}`, { params });
  },
  boletinHijo: async (hijo_id: number, periodo_id: number) => {
    return await apiClient.get<{
      hijo: Estudiante;
      periodo_academico_id: string | number;
      calificaciones: Calificacion[];
      promedio: number;
      aprobado: boolean;
    }>(`/padre/boletin-hijo/${hijo_id}/${periodo_id}`);
  },
  docentesHijo: async (hijo_id: number) => {
    return await apiClient.get<{ docentes: Docente[]; total: number }>(
      `/padre/docentes-hijo/${hijo_id}`,
    );
  },
  horarioHijo: async (
    hijo_id: number,
  ): Promise<{
    hijo: HorarioPortalHijo;
    bloques: BloqueHorarioPortalHijo[];
    message?: string;
  }> => await apiClient.get(`/padre/horario-hijo/${hijo_id}`),
};

// Dashboard Service
export const dashboardService = {
  getStats: async (): Promise<DashboardStats> => {
    const response = await apiClient.get<DashboardStats>("/dashboard/stats");
    return response;
  },
};

// Configuraciones Service
export interface ConfiguracionRegistro {
  id: number;
  clave: string;
  valor: string;
  tipo: string;
  descripcion: string;
  categoria: string;
}

export interface InfoSistemaResponse {
  php_version: string;
  laravel_version: string;
  database: string;
  cache_driver: string;
  timezone: string;
}

export const configuracionService = {
  getAll: async () => {
    return await apiClient.get<Record<string, ConfiguracionRegistro[]>>(
      "/configuraciones",
    );
  },
  obtener: async (clave: string) => {
    return await apiClient.get<{ clave: string; valor: unknown }>(
      `/configuraciones/${clave}`,
    );
  },
  actualizar: async (
    configuraciones: Array<{ clave: string; valor: string | number | boolean }>,
  ) => {
    return await apiClient.post("/configuraciones", { configuraciones });
  },
  limpiarCache: async () => {
    return await apiClient.post("/sistema/limpiar-cache");
  },
  infoSistema: async () => {
    return await apiClient.get<InfoSistemaResponse>("/sistema/info");
  },
  modulosActivos: async () => {
    return await apiClient.get<{
      biblioteca: boolean;
      elecciones: boolean;
      permisos: boolean;
      calificaciones: boolean;
      asistencias: boolean;
      horarios: boolean;
      personal_administrativo: boolean;
    }>("/sistema/modulos-activos");
  },
};

// Notificaciones
export const notificacionService = {
  getAll: async (params?: { no_leidas?: boolean }) => {
    return await apiClient.get<{ data: Notificacion[] }>("/notificaciones", {
      params,
    });
  },
  marcarLeida: async (id: number) => {
    return await apiClient.post(`/notificaciones/${id}/leer`, {});
  },
  marcarTodasLeidas: async () => {
    return await apiClient.post("/notificaciones/leer-todas", {});
  },
};

// Chat
export const chatService = {
  getConversaciones: async (params?: { page?: number; per_page?: number }) =>
    await apiClient.get<{
      data: ChatConversacionConRelaciones[];
      current_page?: number;
      last_page?: number;
      total?: number;
    }>("/chat/conversaciones", { params }),
  crearConversacion: async (data: {
    docente_id?: number | null;
    padre_id?: number | null;
    estudiante_id?: number;
  }) => await apiClient.post<ChatConversacionConRelaciones>(
    "/chat/conversaciones",
    data,
  ),
  getMensajes: async (
    conversacionId: number,
    afterId?: number,
  ): Promise<{ data: ChatMensajeConUsuario[] }> => {
    return await apiClient.get<{ data: ChatMensajeConUsuario[] }>(
      `/chat/conversaciones/${conversacionId}/mensajes`,
      { params: afterId ? { after_id: afterId } : undefined },
    );
  },
  enviarMensaje: async (conversacionId: number, data: { mensaje: string }) => {
    return await apiClient.post(
      `/chat/conversaciones/${conversacionId}/mensajes`,
      data,
    );
  },
};

// Reportes
export interface ReporteSeccionesResponse {
  generado_en: string;
  filtros: string | null;
  totales: {
    secciones: number;
    capacidad: number;
    matriculados: number;
    vacantes: number;
    ocupacion: number;
  };
  niveles: Array<{
    nivel: string;
    secciones: number;
    capacidad: number;
    matriculados: number;
    ocupacion: number;
  }>;
  secciones: Array<{
    id: number;
    grado: string;
    nivel: string;
    nombre: string;
    turno: string | null;
    capacidad: number;
    matriculados: number;
    vacantes: number;
    ocupacion: number;
  }>;
}

export interface NominaSeccionResponse {
  seccion: {
    id: number;
    nombre: string;
    turno: string | null;
    grado: string;
    nivel: string;
    capacidad_maxima: number | null;
  };
  total: number;
  estudiantes: Array<{
    numero: number;
    id: number;
    nombre_completo: string;
    dni: string;
    fecha_nacimiento: string | null;
    estado: string;
    telefono: string | null;
  }>;
}

export const reporteService = {
  estudiantesExcel: async () => {
    return await apiClient.get<Blob>("/reportes/estudiantes/excel", {
      responseType: "blob",
    });
  },
  estudiantesPdf: async () => {
    return await apiClient.get<Blob>("/reportes/estudiantes/pdf", {
      responseType: "blob",
    });
  },
  calificacionesExcel: async (periodo_academico_id?: number) => {
    return await apiClient.get<Blob>("/reportes/calificaciones/excel", {
      responseType: "blob",
      params: { periodo_academico_id },
    });
  },
  calificacionesPdf: async (periodo_academico_id?: number) => {
    return await apiClient.get<Blob>("/reportes/calificaciones/pdf", {
      responseType: "blob",
      params: { periodo_academico_id },
    });
  },
  secciones: async (params?: {
    nivel?: string;
    turno?: string;
    buscar?: string;
  }) => {
    return await apiClient.get<ReporteSeccionesResponse>("/reportes/secciones", {
      params,
    });
  },
  seccionesPdf: async (params?: { nivel?: string; turno?: string }) => {
    return await apiClient.get<Blob>("/reportes/secciones/pdf", {
      responseType: "blob",
      params,
    });
  },
  seccionesExcel: async (params?: { nivel?: string; turno?: string }) => {
    return await apiClient.get<Blob>("/reportes/secciones/excel", {
      responseType: "blob",
      params,
    });
  },
  nominaSeccion: async (seccionId: number) => {
    return await apiClient.get<NominaSeccionResponse>(
      `/reportes/secciones/${seccionId}/nomina`,
    );
  },
  nominaSeccionPdf: async (seccionId: number) => {
    return await apiClient.get<Blob>(
      `/reportes/secciones/${seccionId}/nomina/pdf`,
      { responseType: "blob" },
    );
  },
  nominaSeccionExcel: async (seccionId: number) => {
    return await apiClient.get<Blob>(
      `/reportes/secciones/${seccionId}/nomina/excel`,
      { responseType: "blob" },
    );
  },
};
