"use client";

import {
  Alert,
  Button,
  Card,
  GrillaHorario,
  Input,
  Modal,
  SelectBuscable,
  Table,
} from "@/src/components/ui";
import {
  horarioService,
  materiaService,
  seccionService,
} from "@/src/lib/services";
import {
  DIAS_SEMANA,
  FRANJAS_ACADEMICAS,
  normalizarHora,
  rangoHorario,
} from "@/src/lib/horario";
import { Horario, Materia, Seccion } from "@/src/types/models";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/src/features/auth";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { useModalState } from "@/src/hooks/useModalState";
import { usePermissions } from "@/src/hooks/usePermissions";
import { PermissionGuard } from "@/src/components/auth";

const BLOQUES_RAPIDOS = FRANJAS_ACADEMICAS.filter(
  (franja) => franja.tipo === "clase",
).map((franja) => ({
  etiqueta: `${franja.etiqueta} · ${franja.inicio} - ${franja.fin}`,
  inicio: franja.inicio,
  fin: franja.fin,
}));

const COLORES_MATERIA = [
  "bg-blue-50 border-blue-300 text-blue-900",
  "bg-emerald-50 border-emerald-300 text-emerald-900",
  "bg-amber-50 border-amber-300 text-amber-900",
  "bg-purple-50 border-purple-300 text-purple-900",
  "bg-pink-50 border-pink-300 text-pink-900",
  "bg-indigo-50 border-indigo-300 text-indigo-900",
  "bg-rose-50 border-rose-300 text-rose-900",
  "bg-cyan-50 border-cyan-300 text-cyan-900",
];

export default function HorariosPage() {
  const { user } = useAuth();
  const permissions = usePermissions("horarios");
  const esGestor = user?.role === "admin" || user?.role === "auxiliar";

  const [horarios, setHorarios] = useState<Horario[]>([]);
  const [secciones, setSecciones] = useState<Seccion[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [cargandoHorario, setCargandoHorario] = useState(false);
  const [vista, setVista] = useState<"calendario" | "lista">("calendario");
  const [seccionSeleccionada, setSeccionSeleccionada] = useState("");
  const [formulario, setFormulario] = useState({
    seccion_id: "",
    materia_id: "",
    dia: "",
    hora_inicio: "",
    hora_fin: "",
  });

  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();
  const { isOpen, editingItem, openCreate, openEdit, close } =
    useModalState<Horario>();

  const cargarCatalogos = useCallback(async () => {
    if (!esGestor) {
      setCargandoCatalogos(false);
      return;
    }

    try {
      setCargandoCatalogos(true);

      const [respuestaSecciones, respuestaMaterias] = await Promise.all([
        seccionService.getAll({ all: true, filtros: { solo_conteo: true } }),
        materiaService.getAll({ all: true }),
      ]);

      setSecciones(
        Array.isArray(respuestaSecciones)
          ? respuestaSecciones
          : respuestaSecciones.data,
      );
      setMaterias(
        Array.isArray(respuestaMaterias)
          ? respuestaMaterias
          : respuestaMaterias.data,
      );
    } catch (err) {
      handleError(err, "No se pudieron cargar las secciones");
    } finally {
      setCargandoCatalogos(false);
    }
  }, [esGestor, handleError]);

  const cargarHorarios = useCallback(
    async (seccionId: string) => {
      try {
        setCargandoHorario(true);

        const respuesta = await horarioService.getAll({
          all: true,
          filtros: esGestor && seccionId ? { seccion_id: seccionId } : {},
        });

        const lista = Array.isArray(respuesta) ? respuesta : respuesta.data;
        setHorarios(lista);

        if (!esGestor) {
          const unicas = new Map<number, Seccion>();

          lista.forEach((horario) => {
            if (horario.seccion) {
              unicas.set(horario.seccion_id, horario.seccion);
            }
          });

          setSecciones(Array.from(unicas.values()));
        }
      } catch (err) {
        handleError(err, "Error al cargar el horario");
      } finally {
        setCargandoHorario(false);
      }
    },
    [esGestor, handleError],
  );

  useEffect(() => {
    if (!user) return;

    cargarCatalogos();
  }, [user, cargarCatalogos]);

  useEffect(() => {
    if (esGestor && !seccionSeleccionada) {
      setHorarios([]);
      return;
    }

    cargarHorarios(seccionSeleccionada);
  }, [seccionSeleccionada, cargarHorarios, esGestor]);

  const opcionesSecciones = useMemo(
    () =>
      secciones.map((seccion) => ({
        valor: seccion.id,
        etiqueta: `${seccion.grado?.nombre ?? ""} ${seccion.nombre}`.trim(),
        detalle: seccion.grado?.nivel ?? null,
      })),
    [secciones],
  );

  const opcionesMaterias = useMemo(
    () =>
      materias.map((materia) => ({
        valor: materia.id,
        etiqueta: materia.nombre,
      })),
    [materias],
  );

  const bloquesVisibles = useMemo(() => {
    const base =
      esGestor || !seccionSeleccionada
        ? horarios
        : horarios.filter(
            (horario) => String(horario.seccion_id) === seccionSeleccionada,
          );

    return [...base].sort((a, b) => {
      const ordenDia =
        DIAS_SEMANA.indexOf(a.dia as (typeof DIAS_SEMANA)[number]) -
        DIAS_SEMANA.indexOf(b.dia as (typeof DIAS_SEMANA)[number]);

      if (ordenDia !== 0) return ordenDia;

      return normalizarHora(a.hora_inicio).localeCompare(
        normalizarHora(b.hora_inicio),
      );
    });
  }, [horarios, seccionSeleccionada, esGestor]);

  const colorMateria = (materiaId: number) =>
    COLORES_MATERIA[materiaId % COLORES_MATERIA.length];

  const abrirCrear = () => {
    setFormulario({
      seccion_id: seccionSeleccionada || "",
      materia_id: "",
      dia: "",
      hora_inicio: "",
      hora_fin: "",
    });
    setError(null);
    openCreate();
  };

  const abrirEditar = (horario: Horario) => {
    setFormulario({
      seccion_id: String(horario.seccion_id),
      materia_id: String(horario.materia_id),
      dia: horario.dia,
      hora_inicio: normalizarHora(horario.hora_inicio),
      hora_fin: normalizarHora(horario.hora_fin),
    });
    setError(null);
    openEdit(horario);
  };

  const eliminarHorario = async (horario: Horario) => {
    if (!confirm("¿Eliminar este bloque de horario?")) return;

    try {
      await horarioService.delete(horario.id);
      handleSuccess("Bloque de horario eliminado.");
      cargarHorarios(seccionSeleccionada);
    } catch (err) {
      handleError(err, "No se pudo eliminar el bloque");
    }
  };

  const guardarHorario = async (evento?: React.FormEvent) => {
    evento?.preventDefault();

    if (
      !formulario.materia_id ||
      !formulario.dia ||
      !formulario.hora_inicio ||
      !formulario.hora_fin
    ) {
      setError("Completa curso, día y las horas del bloque.");
      return;
    }

    if (!editingItem && !formulario.seccion_id) {
      setError("Elige la sección del bloque.");
      return;
    }

    if (formulario.hora_fin <= formulario.hora_inicio) {
      setError("La hora de fin debe ser posterior a la hora de inicio.");
      return;
    }

    const datosEditables = {
      materia_id: parseInt(formulario.materia_id),
      dia: formulario.dia,
      hora_inicio: formulario.hora_inicio,
      hora_fin: formulario.hora_fin,
    };

    try {
      if (editingItem) {
        await horarioService.update(editingItem.id, datosEditables);
        handleSuccess("Bloque actualizado.");
      } else {
        await horarioService.create({
          ...datosEditables,
          seccion_id: parseInt(formulario.seccion_id),
        });
        handleSuccess("Bloque registrado.");
      }

      close();
      cargarHorarios(seccionSeleccionada);
    } catch (err) {
      handleError(err, "No se pudo guardar el bloque");
    }
  };

  const aplicarBloqueRapido = (inicio: string, fin: string) => {
    setFormulario((previo) => ({
      ...previo,
      hora_inicio: inicio,
      hora_fin: fin,
    }));
  };

  const columnas = [
    {
      key: "seccion",
      label: "Sección",
      render: (_valor: unknown, horario: Horario) =>
        `${horario.seccion?.grado?.nombre ?? ""} ${horario.seccion?.nombre ?? ""}`.trim() ||
        "—",
    },
    {
      key: "materia",
      label: "Curso",
      render: (_valor: unknown, horario: Horario) =>
        horario.materia?.nombre || "—",
    },
    { key: "dia", label: "Día" },
    {
      key: "hora_inicio",
      label: "Horario",
      render: (_valor: unknown, horario: Horario) =>
        rangoHorario(horario.hora_inicio, horario.hora_fin),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["horarios.view"]}
      fallback={
        <div className="p-6">
          <Alert
            type="error"
            message="No tiene permisos para acceder a esta página."
          />
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Horario</h1>
            <p className="text-gray-600 mt-1">
              Elige una sección y verás su horario. Cada bloque dura 45 minutos:
              son las horas académicas del colegio, no horas cronológicas.
            </p>
          </div>
          {permissions.canCreate && (
            <Button
              variant="primary"
              onClick={abrirCrear}
              disabled={!seccionSeleccionada}
            >
              + Nuevo bloque
            </Button>
          )}
        </div>

        {error && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}
        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        <Card>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <SelectBuscable
                label="Sección"
                opciones={opcionesSecciones}
                valor={seccionSeleccionada}
                onChange={setSeccionSeleccionada}
                vacio="Elegir sección"
                placeholder="Buscar sección..."
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVista("calendario")}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  vista === "calendario"
                    ? "bg-[#04ADBF] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Calendario
              </button>
              <button
                type="button"
                onClick={() => setVista("lista")}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  vista === "lista"
                    ? "bg-[#04ADBF] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Lista
              </button>
            </div>
          </div>
        </Card>

        {cargandoCatalogos ? (
          <Card>
            <p className="py-10 text-center text-gray-600">Cargando...</p>
          </Card>
        ) : esGestor && !seccionSeleccionada ? (
          <Card>
            <Alert
              type="info"
              message="Elige una sección para consultar su horario. Cada franja admite un solo curso, por eso el horario se ve por sección y no todo junto."
            />
          </Card>
        ) : cargandoHorario ? (
          <Card>
            <p className="py-10 text-center text-gray-600">
              Cargando horario...
            </p>
          </Card>
        ) : bloquesVisibles.length === 0 ? (
          <Card>
            <Alert
              type="warning"
              message="Esta sección todavía no tiene bloques de horario."
            />
          </Card>
        ) : vista === "calendario" ? (
          <Card>
            <GrillaHorario
              bloques={bloquesVisibles}
              onSeleccionar={esGestor ? abrirEditar : undefined}
              claseBloque={(horario) => colorMateria(horario.materia_id)}
              renderBloque={(horario) => (
                <>
                  <span className="block text-xs font-bold leading-tight">
                    {horario.materia?.nombre || "Curso"}
                  </span>
                  {esGestor && (
                    <span className="mt-0.5 block truncate text-[10px] text-gray-600">
                      {horario.seccion?.grado?.nombre} {horario.seccion?.nombre}
                    </span>
                  )}
                </>
              )}
            />
          </Card>
        ) : (
          <Card>
            <Table
              columns={columnas}
              data={bloquesVisibles}
              onEdit={permissions.canEdit ? abrirEditar : undefined}
              onDelete={permissions.canDelete ? eliminarHorario : undefined}
            />
          </Card>
        )}

        <Modal
          isOpen={isOpen}
          onClose={close}
          title={editingItem ? "Editar bloque" : "Nuevo bloque de horario"}
          size="lg"
          footer={
            <>
              <Button variant="secondary" onClick={close}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={() => guardarHorario()}>
                Guardar
              </Button>
            </>
          }
        >
          <form onSubmit={guardarHorario} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            <div>
              <SelectBuscable
                label="Sección"
                opciones={opcionesSecciones}
                valor={formulario.seccion_id}
                onChange={(valor) =>
                  setFormulario({ ...formulario, seccion_id: valor })
                }
                placeholder="Buscar sección..."
                disabled
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                {editingItem
                  ? "La sección no se puede cambiar. Si el bloque está en el aula equivocada, elimínalo y créalo de nuevo."
                  : "El bloque se creará en la sección seleccionada en la página."}
              </p>
            </div>

            <SelectBuscable
              label="Curso"
              opciones={opcionesMaterias}
              valor={formulario.materia_id}
              onChange={(valor) =>
                setFormulario({ ...formulario, materia_id: valor })
              }
              placeholder="Buscar curso..."
              required
            />

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Día
              </label>
              <select
                value={formulario.dia}
                onChange={(evento) =>
                  setFormulario({ ...formulario, dia: evento.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Seleccionar día</option>
                {DIAS_SEMANA.map((dia) => (
                  <option key={dia} value={dia}>
                    {dia}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Bloque académico (45 min)
              </label>
              <div className="flex flex-wrap gap-2">
                {BLOQUES_RAPIDOS.map((bloque) => {
                  const activo =
                    formulario.hora_inicio === bloque.inicio &&
                    formulario.hora_fin === bloque.fin;

                  return (
                    <button
                      key={bloque.inicio}
                      type="button"
                      onClick={() =>
                        aplicarBloqueRapido(bloque.inicio, bloque.fin)
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activo
                          ? "border-[#04ADBF] bg-[#04ADBF] text-white"
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {bloque.etiqueta}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Hora inicio"
                type="time"
                value={formulario.hora_inicio}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    hora_inicio: evento.target.value,
                  })
                }
                required
              />
              <Input
                label="Hora fin"
                type="time"
                value={formulario.hora_fin}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    hora_fin: evento.target.value,
                  })
                }
                required
              />
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
