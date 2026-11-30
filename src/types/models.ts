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
  persona?: any;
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
  data?: Record<string, any>;
  leido_at?: string | null;
  created_at: string;
  updated_at: string;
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

export interface ChatMensaje {
  id: number;
  conversacion_id: number;
  user_id: number;
  mensaje: string;
  leido_at?: string | null;
  created_at: string;
  updated_at: string;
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
