// User
export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  role_id: number;
  role_label?: string;
  is_active: boolean;
  created_at: string;
  persona?: {
    id?: number;
    estado?: "activo" | "suspendido" | "egresado";
    nombres?: string;
    apellido_paterno?: string;
    apellido_materno?: string;
    especialidad?: string;
    dni?: string;
    nombre_completo?: string;
    grado?: string;
    seccion?: string;
    email?: string;
    hijos_count?: number;
  };
  // Relaciones específicas por rol
  docente?: {
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    especialidad?: string;
  };
  padre?: {
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
  };
  estudiante?: {
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    codigo: string;
  };
}

export interface PersonaSinUsuario {
  id: number;
  nombre_completo: string;
  dni: string;
  email?: string;
  seccion?: string;
  grado?: string;
  especialidad?: string;
  hijos_count?: number;
  tipo?: string;
}

export interface CreateUserPayload {
  persona_id: number;
  persona_tipo: "estudiante" | "docente" | "padre" | "auxiliar";
  email: string;
  password: string;
  is_active?: boolean;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  is_active?: boolean;
}

// Estudiante
export interface Estudiante {
  id: number;
  user_id?: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo?: string; // Computed field from backend
  dni: string;
  fecha_nacimiento: string;
  direccion?: string;
  telefono?: string;
  seccion_id: number;
  estado?: "activo" | "suspendido" | "egresado";
  seccion?: Seccion;
  padres?: Padre[];
  pivot?: { parentesco?: string | null };
  created_at: string;
  updated_at: string;
}

// Docente
export interface Docente {
  id: number;
  user_id?: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo?: string; // Computed field from backend
  dni: string;
  email: string;
  telefono?: string;
  direccion?: string;
  especialidad?: string;
  asignaciones_count?: number;
  user?: { id: number; is_active: boolean; email?: string };
  created_at: string;
  updated_at: string;
}

// Padre
export interface Padre {
  id: number;
  user_id?: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo?: string; // Computed field from backend
  dni: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  ocupacion?: string;
  estudiantes?: Estudiante[];
  estudiantes_count?: number;
  hijos?: Estudiante[];
  user?: { id: number; is_active: boolean; email?: string };
  created_at: string;
  updated_at: string;
}

// Grado
export interface Grado {
  id: number;
  nombre: string;
  nivel?: string;
  created_at: string;
  updated_at: string;
}

// Seccion
export interface Seccion {
  id: number;
  nombre: string;
  grado_id: number;
  capacidad_maxima?: number;
  turno?: string;
  grado?: Grado;
  estudiantes_count?: number;
  created_at: string;
  updated_at: string;
}

// Materia
export interface Materia {
  id: number;
  nombre: string;
  activo?: boolean;
  asignaciones_count?: number;
  horarios_count?: number;
  calificaciones_count?: number;
  asistencias_count?: number;
  created_at: string;
  updated_at: string;
}

// Nivel académico
export interface Nivel {
  id: number;
  nombre: string;
  orden: number;
  estado: "activo" | "inactivo";
  grados_count?: number;
  created_at?: string;
  updated_at?: string;
}

// Turno académico
export interface Turno {
  id: number;
  nombre: string;
  orden: number;
  estado: "activo" | "inactivo";
  secciones_count?: number;
  created_at?: string;
  updated_at?: string;
}

// Kardex estudiantil
export interface KardexEstudianteResumen {
  id: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo?: string;
  codigo?: string;
  dni: string;
  estado: "activo" | "suspendido" | "egresado";
  seccion: {
    id: number;
    nombre: string;
    grado: {
      id: number;
      nombre: string;
      nivel: string | null;
    } | null;
  } | null;
}

export interface KardexApoderado {
  id: number;
  nombre_completo: string;
  parentesco: string | null;
  telefono: string | null;
  email: string | null;
}

export interface KardexMatricula {
  id: number;
  anio: number | null;
  anio_estado: string | null;
  estado: string;
  tipo: string;
  fecha_matricula: string | null;
  grado: string | null;
  seccion: string | null;
  observacion: string | null;
}

export interface KardexMateriaNota {
  materia_id: number;
  materia: string;
  nota: number | null;
  observaciones: string | null;
}

export interface KardexPeriodo {
  periodo_id: number;
  periodo: string;
  materias: KardexMateriaNota[];
  promedio: number | null;
}

export interface KardexAnioCalificaciones {
  anio: number;
  periodos: KardexPeriodo[];
  promedio: number | null;
}

export interface KardexAsistenciaAnio {
  anio: number;
  total: number;
  presentes: number;
  ausentes: number;
  tardes: number;
  justificadas: number;
}

export interface KardexData {
  estudiante: {
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    nombre_completo: string;
    dni: string;
    codigo: string;
    fecha_nacimiento: string | null;
    direccion: string | null;
    telefono: string | null;
    estado: string;
    seccion: {
      id: number;
      nombre: string;
      grado: {
        id: number;
        nombre: string;
        nivel: string | null;
      } | null;
    } | null;
    apoderados: KardexApoderado[];
  };
  resumen: {
    anios: number;
    promedio_general: number | null;
    total_asistencias: number;
    total_faltas: number;
  };
  matriculas: KardexMatricula[];
  calificaciones: KardexAnioCalificaciones[];
  asistencias: KardexAsistenciaAnio[];
  generado_en: string;
}

// Institución educativa
export interface Institucion {
  id: number;
  nombre: string;
  siglas: string | null;
  codigo_modular: string | null;
  ruc: string | null;
  direccion: string | null;
  telefono: string | null;
  email: string | null;
  web: string | null;
  director: string | null;
  nivel: string | null;
  estado: "activo" | "inactivo";
  es_principal: boolean;
  created_at?: string;
  updated_at?: string;
}

// Año escolar
export interface AnioEscolar {
  id: number;
  anio: number;
  estado: "planificacion" | "abierto" | "cerrado";
  fecha_inicio: string | null;
  fecha_fin: string | null;
  matriculas_count?: number;
  matriculados_count?: number;
  retirados_count?: number;
  secciones_count?: number;
  periodos_count?: number;
  created_at?: string;
  updated_at?: string;
}

// Matrícula
export type EstadoMatricula =
  | "matriculado"
  | "retirado"
  | "trasladado"
  | "culminado";

export type TipoMatricula =
  | "regular"
  | "repite"
  | "traslado_externo"
  | "reincorporacion";

export interface Matricula {
  id: number;
  estudiante_id: number;
  anio_escolar_id: number;
  seccion_id: number;
  estado: EstadoMatricula;
  tipo: TipoMatricula;
  origen: "migracion" | "sistema";
  fecha_matricula: string;
  observacion?: string | null;
  registrado_por?: number | null;
  estudiante?: Estudiante;
  anioEscolar?: AnioEscolar;
  seccion?: Seccion;
  apoderados?: MatriculaApoderado[];
  created_at: string;
  updated_at: string;
}

export interface MatriculaApoderado {
  id: number;
  matricula_id: number;
  padre_id: number;
  tipo: "padre" | "madre" | "apoderado";
  es_contacto_principal: boolean;
  padre?: Padre;
}

export interface VacanteSeccion {
  seccion_id: number;
  seccion: string;
  grado: string | null;
  nivel: string | null;
  capacidad: number;
  ocupadas: number;
  disponibles: number;
}

export interface EstadisticasMatricula {
  anio_escolar_id: number | null;
  anio: number | null;
  estado_anio?: string;
  totales: {
    matriculados: number;
    retirados: number;
    trasladados: number;
    culminados: number;
    total: number;
  };
}

// Periodo Académico
export interface PeriodoAcademico {
  id: number;
  nombre: string;
  anio: number;
  estado: "activo" | "inactivo";
  fecha_inicio: string | null;
  fecha_fin: string | null;
  calificaciones_count?: number;
  asignaciones_count?: number;
  created_at: string;
  updated_at: string;
}

// Asignación Docente Materia
export interface AsignacionDocenteMateria {
  id: number;
  docente_id: number;
  materia_id: number;
  seccion_id: number;
  periodo_academico_id: number;
  docente?: Docente;
  materia?: Materia;
  seccion?: Seccion;
  periodo_academico?: PeriodoAcademico;
  created_at: string;
  updated_at: string;
}

export interface EstudiantePortalDocente {
  id: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  codigo_estudiante: string;
  dni: string | null;
  seccion_id: number;
  seccion: {
    id: number;
    nombre: string;
    grado: { nombre: string; nivel?: string };
  };
  estado_matricula: string | null;
  matriculado: boolean;
}

export interface AsignacionPortalDocente {
  id: number;
  docente_id: number;
  materia_id: number;
  seccion_id: number;
  periodo_academico_id: number;
  materia: Materia;
  seccion: {
    id: number;
    nombre: string;
    grado: { nombre: string; nivel: string };
  };
  periodo_academico: Pick<PeriodoAcademico, "id" | "nombre" | "estado">;
  created_at: string;
  updated_at: string;
}

export interface PadrePortalDocente
  extends Pick<Padre, "id" | "nombres" | "apellido_paterno" | "apellido_materno"> {
  estudiantes: Array<
    Pick<
      Estudiante,
      "id" | "nombres" | "apellido_paterno" | "apellido_materno"
    >
  >;
}

// Horario
export interface Horario {
  id: number;
  seccion_id: number;
  materia_id: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  seccion?: Seccion;
  materia?: Materia;
  created_at: string;
  updated_at: string;
}

// Asistencia
export interface Asistencia {
  id: number;
  estudiante_id: number;
  materia_id: number;
  fecha: string;
  estado: "presente" | "tarde" | "ausente";
  justificada?: boolean;
  motivo_justificacion?: string | null;
  justificado_por?: number | null;
  justificado_at?: string | null;
  observaciones?: string;
  presente?: boolean; // Computed field para compatibilidad
  estudiante?: Estudiante;
  materia?: Materia;
  created_at: string;
  updated_at: string;
}

// Calificación
export interface Calificacion {
  id: number;
  estudiante_id: number;
  materia_id: number;
  periodo_academico_id: number;
  nota: number;
  observaciones?: string | null;
  calificacion_literal?: string | null;
  estudiante?: Estudiante;
  materia?: Materia;
  periodo_academico?: PeriodoAcademico;
  created_at: string;
  updated_at: string;
}

export interface Competencia {
  id: number;
  materia_id: number;
  ciclo: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  orden: number;
  activo: boolean;
  materia?: Pick<Materia, "id" | "nombre">;
  created_at?: string;
  updated_at?: string;
}

export interface CompetenciaPayload {
  materia_id: number;
  ciclo: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  orden?: number;
  activo?: boolean;
}

export interface CompetenciaSeccion {
  seccion: { id: number; nombre: string; ciclo: string | null };
  competencias: Competencia[];
}

export interface CatalogoCompetenciasSeccion {
  seccion: { id: number; nombre: string; ciclo: string | null };
  areas: Array<{
    materia_id: number;
    materia: string | null;
    competencias: Array<
      Pick<Competencia, "id" | "codigo" | "nombre" | "orden">
    >;
  }>;
}

export interface CalificacionCompetenciaRegistro {
  id: number;
  estudiante_id: number;
  competencia_id: number;
  periodo_academico_id: number;
  escala: "literal" | "numerica";
  nivel: string | null;
  nota: number | null;
  conclusion_descriptiva: string | null;
  competencia?: Pick<
    Competencia,
    "id" | "materia_id" | "ciclo" | "codigo" | "nombre"
  > & { materia?: Pick<Materia, "id" | "nombre"> };
  periodo_academico?: Pick<PeriodoAcademico, "id" | "nombre" | "anio">;
}

export interface LibroNotasCurso {
  seccion: { id: number; nombre: string; ciclo: string | null };
  materia: Pick<Materia, "id" | "nombre">;
  periodo: Pick<PeriodoAcademico, "id" | "nombre" | "anio">;
  competencias: Array<Pick<Competencia, "id" | "codigo" | "nombre">>;
  estudiantes: Array<{
    id: number;
    nombres: string;
    apellido_paterno: string;
    apellido_materno: string;
    dni: string | null;
    niveles: Array<{
      competencia_id: number;
      nivel: string | null;
      nota: number | null;
      conclusion_descriptiva: string | null;
    }>;
  }>;
}

export interface CompetenciaConsolidado {
  estudiante: { id: number; nombre_completo: string; ciclo: string };
  periodo: { id: number; nombre: string; anio: number };
  areas: Array<{
    materia_id: number;
    materia: string | null;
    ciclo: string | null;
    competencias: Array<{
      competencia_id: number;
      codigo: string;
      nombre: string;
      nivel: string | null;
      nota: number | null;
      escala: "literal" | "numerica" | null;
      conclusion_descriptiva: string | null;
      registrada: boolean;
    }>;
    requiere_conclusion: boolean;
    completas: boolean;
  }>;
}

export interface RegistroCalificacionCompetencia {
  estudiante_id: number;
  competencia_id: number;
  nivel?: string | null;
  nota?: number | null;
  conclusion_descriptiva?: string | null;
}

export interface ActividadEvaluacion {
  id: number;
  competencia_id: number;
  periodo_academico_id: number;
  nombre: string;
  tipo: string;
  peso: number;
  fecha?: string | null;
  orden?: number;
}

export interface ActividadEvaluacionResponse {
  competencia: {
    id: number;
    codigo: string;
    nombre: string;
    materia: string | null;
    ciclo: string | null;
  };
  actividades: ActividadEvaluacion[];
  peso_total: number;
  notas: Record<
    string,
    Record<string, { nota: number | null; observacion?: string | null }>
  >;
}

export interface ResultadoEvaluacionPonderada {
  promedio: number;
  nivel: string | null;
  peso_total: number;
  actividades: Array<{
    actividad_id: number;
    nombre: string;
    tipo: string;
    peso: number;
    nota: number;
    nivel: string | null;
  }>;
}

export interface EstadisticaCalificacionGrupo {
  promedio: number;
  aprobados: number;
  desaprobados: number;
  total: number;
}

export interface EstadisticasCalificaciones {
  general: EstadisticaCalificacionGrupo & { porcentaje_aprobados: number };
  por_nivel: Record<string, EstadisticaCalificacionGrupo>;
  por_grado: Array<EstadisticaCalificacionGrupo & { grado: string }>;
  distribucion: {
    excelente: number;
    bueno: number;
    regular: number;
    deficiente: number;
  };
}

// Dashboard Stats
export interface DashboardStats {
  estudiantes: number;
  docentes: number;
  padres: number;
  materias: number;
  secciones: number;
  grados: number;
  asistencias_hoy?: number;
  calificaciones_pendientes?: number;
}

// Notificacion
export interface Notificacion {
  id: number;
  user_id?: number;
  titulo: string;
  mensaje: string;
  tipo?: string;
  data?: Record<string, unknown>;
  leido_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoriaLibro {
  id: number;
  nombre: string;
}

export interface LibroBiblioteca {
  id: number;
  titulo: string;
  tipo: "fisico" | "digital";
  autor: string;
  isbn?: string | null;
  editorial?: string | null;
  anio_publicacion?: number | null;
  cantidad_total: number;
  cantidad_disponible: number;
  categoria_id: number;
  categoria?: CategoriaLibro;
  disponible: boolean;
  url_digital?: string | null;
  formato_digital?: string | null;
}

export interface EjemplarLibroBiblioteca {
  id: number;
  codigo: string;
  estado: string;
}

export interface EstudiantePrestamoDisponible {
  user_id: number;
  estudiante_id: number | null;
  nombre_completo: string;
  dni: string | null;
  seccion: string | null;
}

export interface PrestamoBiblioteca {
  id: number;
  libro_id: number;
  ejemplar_id?: number | null;
  ejemplar?: EjemplarLibroBiblioteca | null;
  estudiante_id?: number | null;
  user_id: number;
  fecha_prestamo: string;
  fecha_devolucion: string | null;
  devuelto: boolean;
  estado: "pendiente" | "aprobado" | "rechazado" | "devuelto";
  estudiante?: { nombre_completo?: string };
  libro?: Pick<LibroBiblioteca, "id" | "titulo" | "autor">;
  usuario?: Pick<User, "id" | "name" | "email">;
}

// Chat
export interface ChatConversacion {
  id: number;
  docente_id: number;
  padre_id: number;
  estudiante_id?: number | null;
  ultimo_mensaje_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatConversacionConRelaciones extends ChatConversacion {
  docente?: Docente;
  padre?: Padre;
  estudiante?: Estudiante | null;
  mensajes_no_leidos?: number;
}

export interface ChatMensaje {
  id: number;
  conversacion_id: number;
  user_id: number;
  mensaje: string;
  leido_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMensajeConUsuario extends ChatMensaje {
  user?: Pick<User, "id" | "name">;
}

export interface PortalHijo {
  id: number;
  nombre: string;
  apellido: string;
  codigo: string;
  email: string | null;
  seccion_id: number | null;
  seccion: {
    id: number;
    nombre: string;
    grado: { id: number; nombre: string; nivel: string };
  } | null;
}

export interface HorarioPortalHijo {
  id: number;
  nombre_completo: string;
  seccion: string | null;
  grado?: string | null;
  nivel?: string | null;
  ciclo?: string | null;
}

export interface BloqueHorarioPortalHijo {
  id: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  materia: string | null;
  docente: string | null;
}

// Roles y permisos configurables
export interface Role {
  id: number;
  nombre: string;
  etiqueta: string;
  descripcion: string | null;
  estado: "activo" | "inactivo";
  es_sistema: boolean;
  users_count?: number;
  permisos_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface RoleOption {
  id: number;
  nombre: string;
  etiqueta: string;
}

export interface Permiso {
  id: number;
  modulo: string;
  accion: "view" | "create" | "update" | "delete";
  etiqueta: string;
  descripcion: string | null;
  es_sistema: boolean;
  roles_count?: number;
  created_at?: string;
  updated_at?: string;
}

// Personal administrativo
export interface PersonalAdministrativo {
  id: number;
  user_id: number | null;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  dni: string;
  email: string | null;
  telefono: string | null;
  cargo: string;
  area: string | null;
  fecha_ingreso: string | null;
  estado: "activo" | "inactivo";
  nombre_completo: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    is_active: boolean;
  } | null;
  created_at?: string;
  updated_at?: string;
}
