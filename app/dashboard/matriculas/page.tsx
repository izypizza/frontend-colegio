"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Input,
  Modal,
  Pagination,
  Table,
} from "@/src/components/ui";
import { PermissionGuard } from "@/src/components/auth";
import { UserRole } from "@/src/types";
import { usePermissions } from "@/src/hooks/usePermissions";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import {
  anioEscolarService,
  matriculaService,
  seccionService,
} from "@/src/lib/services";
import { compararGrados, ordenDeGrado, retrocedeSeccion } from "@/src/lib/grados";
import type {
  AnioEscolar,
  EstadoMatricula,
  Estudiante,
  Grado,
  Matricula,
  Seccion,
  VacanteSeccion,
} from "@/src/types/models";

const ETIQUETA_ESTADO: Record<EstadoMatricula, string> = {
  matriculado: "Matriculado",
  retirado: "Retirado",
  trasladado: "Traslado externo",
  culminado: "Culminado",
};

const COLOR_ESTADO: Record<EstadoMatricula, string> = {
  matriculado: "bg-green-100 text-green-800",
  retirado: "bg-red-100 text-red-800",
  trasladado: "bg-amber-100 text-amber-800",
  culminado: "bg-gray-100 text-gray-700",
};

const ETIQUETA_TIPO: Record<string, string> = {
  regular: "Regular",
  repite: "Repite",
  traslado_externo: "Traslado externo",
  reincorporacion: "Reincorporación",
};

const formatearFecha = (valor?: string | null) =>
  valor
    ? new Date(`${valor.split("T")[0]}T00:00:00`).toLocaleDateString("es-PE")
    : "—";

const mensajeDeError = (err: unknown, porDefecto: string): string => {
  const error = err as {
    response?: {
      data?: { errors?: Record<string, unknown>; message?: string };
    };
    message?: string;
  };
  const errores = error?.response?.data?.errors;

  if (errores && typeof errores === "object") {
    for (const lista of Object.values(errores)) {
      if (Array.isArray(lista) && typeof lista[0] === "string") {
        return lista[0];
      }
    }
  }

  return error?.response?.data?.message || error?.message || porDefecto;
};

interface FormularioMatricula {
  estudiante_id: string;
  anio_escolar_id: string;
  seccion_id: string;
  tipo: string;
  observacion: string;
}

const formularioInicial: FormularioMatricula = {
  estudiante_id: "",
  anio_escolar_id: "",
  seccion_id: "",
  tipo: "regular",
  observacion: "",
};

interface FormularioPersona {
  dni: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  fecha_nacimiento: string;
  telefono: string;
  direccion: string;
  apoderado_dni: string;
  apoderado_nombres: string;
  apoderado_apellido_paterno: string;
  apoderado_apellido_materno: string;
  apoderado_tipo: "padre" | "madre" | "apoderado";
}

const personaInicial: FormularioPersona = {
  dni: "",
  nombres: "",
  apellido_paterno: "",
  apellido_materno: "",
  fecha_nacimiento: "",
  telefono: "",
  direccion: "",
  apoderado_dni: "",
  apoderado_nombres: "",
  apoderado_apellido_paterno: "",
  apoderado_apellido_materno: "",
  apoderado_tipo: "apoderado",
};

export default function MatriculasPage() {
  const permissions = usePermissions("matriculas");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  const [anios, setAnios] = useState<AnioEscolar[]>([]);
  const [anioSeleccionado, setAnioSeleccionado] = useState<number | null>(null);
  const [cargandoAnios, setCargandoAnios] = useState(true);
  const [secciones, setSecciones] = useState<Seccion[]>([]);
  const [vacantes, setVacantes] = useState<VacanteSeccion[]>([]);
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [estudiantesDisponibles, setEstudiantesDisponibles] = useState<
    Estudiante[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroSeccion, setFiltroSeccion] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(25);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [ultimaPagina, setUltimaPagina] = useState(1);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoRegistro, setModoRegistro] = useState<"nuevo" | "existente">(
    "existente",
  );
  const [persona, setPersona] = useState<FormularioPersona>(personaInicial);
  const [formulario, setFormulario] =
    useState<FormularioMatricula>(formularioInicial);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  const [traslado, setTraslado] = useState<Matricula | null>(null);
  const [gradoDestino, setGradoDestino] = useState("");
  const [seccionDestino, setSeccionDestino] = useState("");
  const [tipoCambio, setTipoCambio] = useState<"regular" | "repite">(
    "regular",
  );
  const [motivoTraslado, setMotivoTraslado] = useState("");

  const cargarAnios = useCallback(async () => {
    try {
      const lista = await anioEscolarService.listar();
      setAnios(lista);

      const preferido =
        lista.find((anio) => anio.estado === "abierto") ?? lista[0];

      if (preferido) {
        setAnioSeleccionado((actual) => actual ?? preferido.id);
      }
    } catch (err) {
      handleError(err, "No se pudieron cargar los años escolares");
    } finally {
      setCargandoAnios(false);
    }
  }, [handleError]);

  const crearAnioActual = async () => {
    const anio = new Date().getFullYear();

    try {
      const respuesta = await anioEscolarService.crear(anio);
      handleSuccess(respuesta.message);
      await cargarAnios();
    } catch (err) {
      handleError(err, "No se pudo crear el año escolar");
    }
  };

  const cargarSecciones = useCallback(async () => {
    try {
      const respuesta = await seccionService.getAll({
        all: true,
        filtros: { solo_conteo: true },
      });
      setSecciones(Array.isArray(respuesta) ? respuesta : respuesta.data);
    } catch (err) {
      handleError(err, "No se pudieron cargar las secciones");
    }
  }, [handleError]);

  const cargarMatriculas = useCallback(
    async (anioId: number, silencioso = false) => {
      try {
        if (!silencioso) {
          setLoading(true);
        }

        const respuesta = await matriculaService.listar({
          anio_escolar_id: anioId,
          seccion_id: filtroSeccion ? Number(filtroSeccion) : undefined,
          estado: filtroEstado || undefined,
          buscar: busquedaAplicada || undefined,
          page: pagina,
          per_page: porPagina,
        });

        setMatriculas(respuesta.data);
        setTotalRegistros(respuesta.total);
        setUltimaPagina(respuesta.last_page);
      } catch (err) {
        handleError(err, "No se pudieron cargar las matrículas");
      } finally {
        setLoading(false);
      }
    },
    [busquedaAplicada, filtroEstado, filtroSeccion, pagina, porPagina, handleError],
  );

  const cargarVacantes = useCallback(
    async (anioId: number) => {
      try {
        const respuesta = await matriculaService.vacantes(anioId);
        setVacantes(respuesta.secciones);
      } catch (err) {
        handleError(err, "No se pudieron calcular las vacantes");
      }
    },
    [handleError],
  );

  useEffect(() => {
    cargarAnios();
    cargarSecciones();
  }, [cargarAnios, cargarSecciones]);

  useEffect(() => {
    if (!anioSeleccionado) {
      return;
    }

    cargarMatriculas(anioSeleccionado);
    cargarVacantes(anioSeleccionado);
  }, [anioSeleccionado, cargarMatriculas, cargarVacantes]);

  // Espera a que el usuario deje de escribir antes de consultar. Antes cada
  // tecla disparaba una petición completa y el listado se sentía lento.
  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      setBusquedaAplicada(busqueda.trim());
      setPagina(1);
    }, 350);

    return () => window.clearTimeout(temporizador);
  }, [busqueda]);

  const refrescar = async () => {
    if (!anioSeleccionado) {
      return;
    }

    await Promise.all([
      cargarMatriculas(anioSeleccionado, true),
      cargarVacantes(anioSeleccionado),
    ]);
  };

  const abrirModalMatricula = async () => {
    if (!anioSeleccionado) {
      return;
    }

    setFormulario({
      ...formularioInicial,
      anio_escolar_id: String(anioSeleccionado),
    });
    setPersona(personaInicial);
    setModoRegistro("existente");
    setErrorFormulario(null);
    setError(null);
    setModalAbierto(true);

    try {
      const lista =
        await matriculaService.estudiantesSinMatricula(anioSeleccionado);
      setEstudiantesDisponibles(lista);
    } catch (err) {
      handleError(err, "No se pudo cargar la lista de estudiantes");
    }
  };

  const handleSubmit = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setErrorFormulario(null);

    if (!formulario.seccion_id) {
      setErrorFormulario("Selecciona la sección de destino.");
      return;
    }

    setGuardando(true);

    try {
      if (modoRegistro === "nuevo") {
        if (
          !persona.dni ||
          !persona.nombres ||
          !persona.apellido_paterno ||
          !persona.apellido_materno ||
          !persona.fecha_nacimiento
        ) {
          setErrorFormulario(
            "Completa DNI, nombres, apellidos y fecha de nacimiento.",
          );
          setGuardando(false);
          return;
        }

        const respuesta = await matriculaService.registroCompleto({
          dni: persona.dni,
          nombres: persona.nombres,
          apellido_paterno: persona.apellido_paterno,
          apellido_materno: persona.apellido_materno,
          fecha_nacimiento: persona.fecha_nacimiento,
          anio_escolar_id: Number(formulario.anio_escolar_id),
          seccion_id: Number(formulario.seccion_id),
          tipo: formulario.tipo,
          observacion: formulario.observacion.trim() || undefined,
          telefono: persona.telefono || undefined,
          direccion: persona.direccion || undefined,
          apoderado: persona.apoderado_dni
            ? {
                dni: persona.apoderado_dni,
                nombres: persona.apoderado_nombres || undefined,
                apellido_paterno:
                  persona.apoderado_apellido_paterno || undefined,
                apellido_materno:
                  persona.apoderado_apellido_materno || undefined,
                tipo: persona.apoderado_tipo,
                es_contacto_principal: true,
              }
            : undefined,
        });

        handleSuccess(respuesta.message);
      } else {
        if (!formulario.estudiante_id) {
          setErrorFormulario("Selecciona el estudiante.");
          setGuardando(false);
          return;
        }

        const respuesta = await matriculaService.matricular({
          estudiante_id: Number(formulario.estudiante_id),
          anio_escolar_id: Number(formulario.anio_escolar_id),
          seccion_id: Number(formulario.seccion_id),
          tipo: formulario.tipo,
          observacion: formulario.observacion.trim() || undefined,
        });

        handleSuccess(respuesta.message);
      }

      setModalAbierto(false);
      await refrescar();
    } catch (err) {
      setErrorFormulario(
        mensajeDeError(err, "No se pudo registrar la matrícula"),
      );
      handleError(err, "No se pudo registrar la matrícula");
    } finally {
      setGuardando(false);
    }
  };

  const gradosDisponibles = useMemo(() => {
    const mapa = new Map<number, Grado>();

    secciones.forEach((seccion) => {
      if (seccion.grado) {
        mapa.set(seccion.grado.id, seccion.grado);
      }
    });

    return Array.from(mapa.values()).sort(compararGrados);
  }, [secciones]);

  const gradoActual = traslado?.seccion?.grado;
  const gradoDestinoObj = gradosDisponibles.find(
    (grado) => String(grado.id) === gradoDestino,
  );
  const ordenActual = ordenDeGrado(gradoActual);
  const ordenDestino = ordenDeGrado(gradoDestinoObj);
  const esRetrocesoGrado =
    Boolean(gradoDestino) && ordenDestino < ordenActual;
  const esAvance = Boolean(gradoDestino) && ordenDestino > ordenActual;

  const seccionesDestino = useMemo(() => {
    if (!gradoDestino) return [];

    return secciones
      .filter(
        (seccion) =>
          String(seccion.grado_id) === gradoDestino &&
          seccion.id !== traslado?.seccion_id,
      )
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [secciones, gradoDestino, traslado]);

  const seccionDestinoObj = seccionesDestino.find(
    (seccion) => String(seccion.id) === seccionDestino,
  );
  const esRetrocesoSeccion =
    !esRetrocesoGrado &&
    Boolean(seccionDestinoObj) &&
    retrocedeSeccion(
      traslado?.seccion
        ? {
            nombre: traslado.seccion.nombre,
            grado_id: traslado.seccion.grado_id,
          }
        : null,
      seccionDestinoObj
        ? {
            nombre: seccionDestinoObj.nombre,
            grado_id: seccionDestinoObj.grado_id,
          }
        : null,
    );
  const esRetroceso = esRetrocesoGrado || esRetrocesoSeccion;

  const abrirTraslado = (matricula: Matricula) => {
    setTraslado(matricula);
    setGradoDestino(String(matricula.seccion?.grado?.id ?? ""));
    setSeccionDestino("");
    setTipoCambio(matricula.tipo === "repite" ? "repite" : "regular");
    setMotivoTraslado("");
    setErrorFormulario(null);
    setError(null);
    setSuccess(null);
  };

  const confirmarTraslado = async () => {
    if (!traslado || !gradoDestino || !seccionDestino) {
      setErrorFormulario("Selecciona el grado y la sección de destino.");
      return;
    }

    if (esRetroceso && tipoCambio !== "repite") {
      setErrorFormulario(
        "Para retroceder de grado, marca el tipo de matrícula como «Repite».",
      );
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const respuesta = await matriculaService.actualizar(traslado.id, {
        seccion_id: Number(seccionDestino),
        tipo: tipoCambio,
        observacion: motivoTraslado.trim() || undefined,
      });

      handleSuccess(respuesta.message);
      setTraslado(null);
      await refrescar();
    } catch (err) {
      const mensaje = mensajeDeError(
        err,
        "No se pudo cambiar el grado y la sección",
      );
      setErrorFormulario(mensaje);
      handleError(err, "No se pudo cambiar el grado y la sección");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (
    matricula: Matricula,
    estado: EstadoMatricula,
  ) => {
    const mensajes: Record<string, string> = {
      retirado:
        "¿Registrar el retiro de este estudiante? Conserva su historial.",
      matriculado: "¿Reactivar la matrícula de este estudiante?",
      trasladado: "¿Marcar la matrícula como traslado externo?",
      culminado: "¿Marcar la matrícula como culminada?",
    };

    if (!confirm(mensajes[estado] ?? "¿Confirmar el cambio de estado?")) {
      return;
    }

    try {
      const respuesta = await matriculaService.actualizar(matricula.id, {
        estado,
      });
      handleSuccess(respuesta.message);
      await refrescar();
    } catch (err) {
      handleError(err, "No se pudo actualizar el estado de la matrícula");
    }
  };

  const vacantesPorSeccion = (seccionId: number) =>
    vacantes.find((vacante) => vacante.seccion_id === seccionId);

  const etiquetaSeccion = (seccion: Seccion) => {
    const vacante = vacantesPorSeccion(seccion.id);
    const detalle = vacante
      ? ` · ${vacante.ocupadas}/${vacante.capacidad}`
      : "";

    return `${seccion.nombre} - ${seccion.grado?.nombre ?? ""}${detalle}`;
  };

  const totalMatriculados = vacantes.reduce(
    (total, vacante) => total + vacante.ocupadas,
    0,
  );
  const totalDisponibles = vacantes.reduce(
    (total, vacante) => total + vacante.disponibles,
    0,
  );
  const capacidadTotal = vacantes.reduce(
    (total, vacante) => total + vacante.capacidad,
    0,
  );
  const porcentajeOcupacion =
    capacidadTotal > 0
      ? Math.round((totalMatriculados / capacidadTotal) * 100)
      : 0;

  const anioActual = anios.find((anio) => anio.id === anioSeleccionado);

  const columns = [
    {
      key: "estudiante",
      label: "Estudiante",
      render: (_valor: unknown, matricula: Matricula) => (
        <div>
          <p className="text-sm font-medium text-gray-900">
            {matricula.estudiante
              ? `${matricula.estudiante.apellido_paterno} ${matricula.estudiante.apellido_materno}, ${matricula.estudiante.nombres}`
              : "—"}
          </p>
          <p className="text-xs text-gray-500">
            DNI {matricula.estudiante?.dni ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "seccion",
      label: "Grado y Sección",
      render: (_valor: unknown, matricula: Matricula) => (
        <span className="text-sm text-gray-700">
          {matricula.seccion?.grado?.nombre ?? ""}{" "}
          {matricula.seccion?.nombre ? `"${matricula.seccion.nombre}"` : "—"}
        </span>
      ),
    },
    {
      key: "apoderados",
      label: "Apoderado",
      render: (_valor: unknown, matricula: Matricula) => {
        const apoderados = matricula.apoderados ?? [];

        if (apoderados.length === 0) {
          return <span className="text-xs text-gray-400">Sin registrar</span>;
        }

        const principal =
          apoderados.find((apoderado) => apoderado.es_contacto_principal) ??
          apoderados[0];

        return (
          <div>
            <p className="text-sm text-gray-800">
              {principal.padre
                ? `${principal.padre.nombres} ${principal.padre.apellido_paterno}`
                : "—"}
            </p>
            <p className="text-xs text-gray-500 capitalize">
              {principal.tipo}
              {apoderados.length > 1 ? ` · +${apoderados.length - 1}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      key: "tipo",
      label: "Tipo",
      render: (valor: unknown) => (
        <span className="text-sm text-gray-700">
          {ETIQUETA_TIPO[String(valor)] ?? String(valor)}
        </span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (valor: unknown) => {
        const estado = valor as EstadoMatricula;

        return (
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${COLOR_ESTADO[estado] ?? "bg-gray-100 text-gray-700"}`}
          >
            {ETIQUETA_ESTADO[estado] ?? estado}
          </span>
        );
      },
    },
    {
      key: "fecha_matricula",
      label: "Matriculado el",
      render: (valor: unknown) => (
        <span className="text-sm text-gray-600">
          {formatearFecha(valor as string)}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard requiredPermissions={["matriculas.view"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Matrículas</h1>
            <p className="text-sm text-gray-500">
              Registra y controla la matrícula de cada estudiante por año
              escolar
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={anioSeleccionado ?? ""}
              onChange={(evento) => {
                setAnioSeleccionado(Number(evento.target.value));
                setPagina(1);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
            >
              {anios.map((anio) => (
                <option key={anio.id} value={anio.id}>
                  {anio.anio} · {anio.estado}
                </option>
              ))}
            </select>
            {permissions.canCreate && (
              <Button
                variant="primary"
                onClick={abrirModalMatricula}
                disabled={!anioSeleccionado}
              >
                + Matricular alumno
              </Button>
            )}
          </div>
        </div>

        {!cargandoAnios && anios.length === 0 && (
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Todavía no hay un año escolar registrado
                </p>
                <p className="text-sm text-gray-500">
                  Crea el año en curso para poder matricular y calcular
                  vacantes.
                </p>
              </div>
              {permissions.canCreate && (
                <Button variant="primary" onClick={crearAnioActual}>
                  Crear año {new Date().getFullYear()}
                </Button>
              )}
            </div>
          </Card>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Matriculados
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
              {totalMatriculados}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {anioActual ? `Año ${anioActual.anio}` : "Sin año"}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Vacantes libres
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#04ADBF]">
              {totalDisponibles}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {vacantes.length} secciones
            </p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Ocupación
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
              {porcentajeOcupacion}%
            </p>
            <p className="mt-1 text-xs text-gray-500">Ocupación de aulas</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Registros
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
              {totalRegistros}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {anioActual?.estado === "abierto"
                ? "Año abierto"
                : "Año no abierto"}
            </p>
          </Card>
        </div>

        <Card>
          <div className="flex flex-col md:flex-row gap-3 mb-4">
            <div className="flex-1">
              <Input
                label="Buscar"
                placeholder="Nombre, apellidos o DNI"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Sección
              </label>
              <select
                value={filtroSeccion}
                onChange={(evento) => {
                  setFiltroSeccion(evento.target.value);
                  setPagina(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
              >
                <option value="">Todas</option>
                {secciones.map((seccion) => (
                  <option key={seccion.id} value={seccion.id}>
                    {seccion.nombre} - {seccion.grado?.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Estado
              </label>
              <select
                value={filtroEstado}
                onChange={(evento) => {
                  setFiltroEstado(evento.target.value);
                  setPagina(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
              >
                <option value="">Todos</option>
                <option value="matriculado">Matriculado</option>
                <option value="retirado">Retirado</option>
                <option value="trasladado">Traslado externo</option>
                <option value="culminado">Culminado</option>
              </select>
            </div>
          </div>

          <Table
            columns={columns}
            data={matriculas}
            loading={loading}
            extraActions={
              permissions.canEdit
                ? (matricula: Matricula) => (
                    <div className="flex flex-wrap gap-1">
                      {matricula.estado === "matriculado" && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => abrirTraslado(matricula)}
                          >
                            Cambiar grado/sección
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => cambiarEstado(matricula, "retirado")}
                          >
                            Retirar
                          </Button>
                        </>
                      )}
                      {(matricula.estado === "retirado" ||
                        matricula.estado === "trasladado") && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() =>
                            cambiarEstado(matricula, "matriculado")
                          }
                        >
                          Reactivar
                        </Button>
                      )}
                      {matricula.estado === "matriculado" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => cambiarEstado(matricula, "culminado")}
                        >
                          Culminar
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />

          {totalRegistros > 0 && (
            <div className="mt-4">
              <Pagination
                currentPage={pagina}
                lastPage={ultimaPagina}
                total={totalRegistros}
                perPage={porPagina}
                onPageChange={setPagina}
                onPerPageChange={(valor) => {
                  setPorPagina(valor);
                  setPagina(1);
                }}
              />
            </div>
          )}
        </Card>

        <Modal
          isOpen={modalAbierto}
          onClose={() => setModalAbierto(false)}
          title="Matricular alumno"
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorFormulario && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {errorFormulario}
              </div>
            )}
            {error && !errorFormulario && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-2 border-b border-gray-200">
              <button
                type="button"
                onClick={() => setModoRegistro("existente")}
                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  modoRegistro === "existente"
                    ? "border-[#04ADBF] text-[#04ADBF]"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Alumno ya registrado
              </button>
              <button
                type="button"
                onClick={() => setModoRegistro("nuevo")}
                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  modoRegistro === "nuevo"
                    ? "border-[#04ADBF] text-[#04ADBF]"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Registrar persona nueva
              </button>
            </div>

            {modoRegistro === "nuevo" ? (
              <>
                <div className="rounded-lg border border-[#04ADBF]/30 bg-[#04ADBF]/5 p-3 text-xs text-gray-600">
                  Si el DNI ya existe en el sistema no se crea un alumno
                  duplicado: se reutiliza esa persona y solo se registra su
                  matrícula del año.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="DNI del estudiante"
                    value={persona.dni}
                    onChange={(evento) =>
                      setPersona({ ...persona, dni: evento.target.value })
                    }
                    placeholder="70123456"
                    maxLength={8}
                    required
                  />
                  <Input
                    label="Fecha de nacimiento"
                    type="date"
                    value={persona.fecha_nacimiento}
                    onChange={(evento) =>
                      setPersona({
                        ...persona,
                        fecha_nacimiento: evento.target.value,
                      })
                    }
                    required
                  />
                  <Input
                    label="Nombres"
                    value={persona.nombres}
                    onChange={(evento) =>
                      setPersona({ ...persona, nombres: evento.target.value })
                    }
                    required
                  />
                  <Input
                    label="Apellido paterno"
                    value={persona.apellido_paterno}
                    onChange={(evento) =>
                      setPersona({
                        ...persona,
                        apellido_paterno: evento.target.value,
                      })
                    }
                    required
                  />
                  <Input
                    label="Apellido materno"
                    value={persona.apellido_materno}
                    onChange={(evento) =>
                      setPersona({
                        ...persona,
                        apellido_materno: evento.target.value,
                      })
                    }
                    required
                  />
                  <Input
                    label="Teléfono (opcional)"
                    value={persona.telefono}
                    onChange={(evento) =>
                      setPersona({ ...persona, telefono: evento.target.value })
                    }
                    pattern="9[0-9]{8}"
                    placeholder="984112233"
                  />
                </div>
                <Input
                  label="Dirección (opcional)"
                  value={persona.direccion}
                  onChange={(evento) =>
                    setPersona({ ...persona, direccion: evento.target.value })
                  }
                  placeholder="Av. Principal 123"
                />

                <div className="border-t border-gray-200 pt-3">
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    Apoderado (opcional)
                  </p>
                  <p className="text-xs text-gray-500 mb-3">
                    Si el DNI ya existe se reutiliza el apoderado registrado.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="DNI del apoderado"
                      value={persona.apoderado_dni}
                      onChange={(evento) =>
                        setPersona({
                          ...persona,
                          apoderado_dni: evento.target.value,
                        })
                      }
                      maxLength={8}
                      placeholder="40123456"
                    />
                    <Input
                      label="Nombres del apoderado"
                      value={persona.apoderado_nombres}
                      onChange={(evento) =>
                        setPersona({
                          ...persona,
                          apoderado_nombres: evento.target.value,
                        })
                      }
                    />
                    <Input
                      label="Apellido paterno"
                      value={persona.apoderado_apellido_paterno}
                      onChange={(evento) =>
                        setPersona({
                          ...persona,
                          apoderado_apellido_paterno: evento.target.value,
                        })
                      }
                    />
                    <Input
                      label="Apellido materno"
                      value={persona.apoderado_apellido_materno}
                      onChange={(evento) =>
                        setPersona({
                          ...persona,
                          apoderado_apellido_materno: evento.target.value,
                        })
                      }
                    />
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Parentesco
                      </label>
                      <select
                        value={persona.apoderado_tipo}
                        onChange={(evento) =>
                          setPersona({
                            ...persona,
                            apoderado_tipo: evento.target.value as
                              | "padre"
                              | "madre"
                              | "apoderado",
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
                      >
                        <option value="padre">Padre</option>
                        <option value="madre">Madre</option>
                        <option value="apoderado">Apoderado</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Estudiante sin matrícula
                </label>
                <select
                  value={formulario.estudiante_id}
                  onChange={(evento) =>
                    setFormulario({
                      ...formulario,
                      estudiante_id: evento.target.value,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
                  required
                >
                  <option value="">Seleccionar estudiante</option>
                  {estudiantesDisponibles.map((estudiante) => (
                    <option key={estudiante.id} value={estudiante.id}>
                      {estudiante.apellido_paterno}{" "}
                      {estudiante.apellido_materno}, {estudiante.nombres} · DNI{" "}
                      {estudiante.dni}
                    </option>
                  ))}
                </select>
                {estudiantesDisponibles.length === 0 ? (
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <p>
                      No hay estudiantes sin matrícula en este año. Si la
                      persona es nueva, regístrala desde la pestaña
                      «Registrar persona nueva».
                    </p>
                    <button
                      type="button"
                      className="mt-2 font-semibold text-[#04ADBF] underline"
                      onClick={() => setModoRegistro("nuevo")}
                    >
                      Registrar persona nueva
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">
                    Solo se listan estudiantes habilitados que aún no tienen
                    matrícula en el año seleccionado.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Sección de destino
              </label>
              <select
                value={formulario.seccion_id}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    seccion_id: evento.target.value,
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
                required
              >
                <option value="">Seleccionar sección</option>
                {secciones.map((seccion) => {
                  const vacante = vacantesPorSeccion(seccion.id);
                  const sinVacantes = vacante && vacante.disponibles <= 0;

                  return (
                    <option
                      key={seccion.id}
                      value={seccion.id}
                      disabled={sinVacantes}
                    >
                      {etiquetaSeccion(seccion)}
                      {sinVacantes ? " · SIN VACANTES" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Tipo de matrícula
              </label>
              <select
                value={formulario.tipo}
                onChange={(evento) =>
                  setFormulario({ ...formulario, tipo: evento.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
              >
                <option value="regular">Regular</option>
                <option value="repite">Repite el grado</option>
                <option value="traslado_externo">Traslado externo</option>
                <option value="reincorporacion">Reincorporación</option>
              </select>
            </div>

            <Input
              label="Observación (opcional)"
              value={formulario.observacion}
              onChange={(evento) =>
                setFormulario({
                  ...formulario,
                  observacion: evento.target.value,
                })
              }
              placeholder="Matrícula condicional, documentación pendiente..."
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalAbierto(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={guardando}>
                {guardando ? "Guardando..." : "Registrar matrícula"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={traslado !== null}
          onClose={() => setTraslado(null)}
          title="Cambiar grado y sección"
          size="lg"
        >
          <div className="space-y-4">
            {errorFormulario && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {errorFormulario}
              </div>
            )}
            {error && !errorFormulario && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <p className="text-gray-600">
                Estudiante:{" "}
                <span className="font-medium text-gray-900">
                  {traslado?.estudiante
                    ? `${traslado.estudiante.apellido_paterno} ${traslado.estudiante.apellido_materno}, ${traslado.estudiante.nombres}`
                    : "—"}
                </span>
              </p>
              <p className="mt-1 text-gray-600">
                Actualmente:{" "}
                <span className="font-medium text-gray-900">
                  {gradoActual?.nombre ?? "—"}{" "}
                  {traslado?.seccion ? `· Sección "${traslado.seccion.nombre}"` : ""}
                </span>
              </p>
              <p className="mt-1 text-xs text-gray-500">
                El grado indica la trayectoria (1° a 6° primaria, 1° a 5°
                secundaria) y la sección reparte a los estudiantes de ese grado.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nuevo grado
              </label>
              <select
                value={gradoDestino}
                onChange={(evento) => {
                  setGradoDestino(evento.target.value);
                  setSeccionDestino("");
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
              >
                <option value="">Seleccionar grado</option>
                {gradosDisponibles.map((grado) => {
                  const retrocede = ordenDeGrado(grado) < ordenActual;

                  return (
                    <option key={grado.id} value={grado.id}>
                      {grado.nombre}
                      {retrocede ? " · retroceso (requiere Repite)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nueva sección
              </label>
              <select
                value={seccionDestino}
                onChange={(evento) => setSeccionDestino(evento.target.value)}
                disabled={!gradoDestino}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF] disabled:bg-gray-100 disabled:text-gray-500"
              >
                <option value="">
                  {gradoDestino
                    ? "Seleccionar sección"
                    : "Elige primero el grado"}
                </option>
                {seccionesDestino.map((seccion) => {
                  const vacante = vacantesPorSeccion(seccion.id);
                  const sinVacantes = vacante && vacante.disponibles <= 0;

                  return (
                    <option
                      key={seccion.id}
                      value={seccion.id}
                      disabled={sinVacantes}
                    >
                      Sección {seccion.nombre}
                      {vacante
                        ? ` · ${vacante.ocupadas}/${vacante.capacidad}`
                        : ""}
                      {sinVacantes ? " · SIN VACANTES" : ""}
                    </option>
                  );
                })}
              </select>
              {gradoDestino && seccionesDestino.length === 0 ? (
                <p className="mt-1 text-xs text-amber-700">
                  Este grado no tiene otra sección disponible.
                </p>
              ) : (
                <p className="mt-1 text-xs text-gray-500">
                  Solo se muestran secciones del grado elegido con cupo.
                </p>
              )}
            </div>

            {esRetroceso && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {esRetrocesoGrado ? (
                  <>
                    Estás retrocediendo de <strong>{gradoActual?.nombre}</strong>{" "}
                    a <strong>{gradoDestinoObj?.nombre}</strong>. Solo se permite
                    si el estudiante repite el grado.
                  </>
                ) : (
                  <>
                    Estás retrocediendo de la sección{" "}
                    <strong>{traslado?.seccion?.nombre}</strong> a la sección{" "}
                    <strong>{seccionDestinoObj?.nombre}</strong> dentro de{" "}
                    <strong>{gradoDestinoObj?.nombre}</strong>. Solo se permite
                    marcando el tipo «Repite».
                  </>
                )}
              </div>
            )}
            {esAvance && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                Avance de <strong>{gradoActual?.nombre}</strong> a{" "}
                <strong>{gradoDestinoObj?.nombre}</strong>.
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Tipo de matrícula
              </label>
              <select
                value={tipoCambio}
                onChange={(evento) =>
                  setTipoCambio(evento.target.value as "regular" | "repite")
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
              >
                <option value="regular">Regular</option>
                <option value="repite">
                  Repite (permite retroceder de grado o sección)
                </option>
              </select>
              {esRetroceso && tipoCambio !== "repite" && (
                <p className="mt-1 text-xs font-semibold text-red-600">
                  Marca «Repite» para confirmar el retroceso.
                </p>
              )}
            </div>

            <Input
              label="Motivo (opcional)"
              value={motivoTraslado}
              onChange={(evento) => setMotivoTraslado(evento.target.value)}
              placeholder="Reorganización de aulas, repetición del grado, solicitud del apoderado..."
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTraslado(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={
                  guardando || (esRetroceso && tipoCambio !== "repite")
                }
                onClick={confirmarTraslado}
              >
                {guardando ? "Cambiando..." : "Confirmar cambio"}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
