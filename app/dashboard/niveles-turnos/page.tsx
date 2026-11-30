"use client";

import { PermissionGuard } from "@/src/components/auth";
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Pagination,
  Table,
} from "@/src/components/ui";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { usePermissions } from "@/src/hooks/usePermissions";
import {
  nivelService,
  nivelesTurnosService,
  turnoService,
  type DatosCatalogo,
  type ResumenCatalogo,
} from "@/src/lib/services";
import { descargarBlob } from "@/src/lib/utils";
import { UserRole } from "@/src/types";
import { useCallback, useEffect, useState } from "react";

type TipoCatalogo = "nivel" | "turno";

interface FilaCatalogo {
  id: number;
  nombre: string;
  orden: number;
  estado: "activo" | "inactivo";
  uso: number;
  tipo: TipoCatalogo;
}

const resumenVacio = (): ResumenCatalogo => ({
  total: 0,
  activos: 0,
  inactivos: 0,
});

const capitalizar = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const claseEstado = (estado: FilaCatalogo["estado"]) =>
  estado === "activo"
    ? "bg-green-100 text-green-800"
    : "bg-gray-100 text-gray-700";

export default function NivelesTurnosPage() {
  const [tab, setTab] = useState<TipoCatalogo>("nivel");
  const [niveles, setNiveles] = useState<FilaCatalogo[]>([]);
  const [turnos, setTurnos] = useState<FilaCatalogo[]>([]);
  const [resumenNiveles, setResumenNiveles] =
    useState<ResumenCatalogo>(resumenVacio());
  const [resumenTurnos, setResumenTurnos] =
    useState<ResumenCatalogo>(resumenVacio());
  const [paginaNiveles, setPaginaNiveles] = useState(1);
  const [paginaTurnos, setPaginaTurnos] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [totalNiveles, setTotalNiveles] = useState(0);
  const [totalTurnos, setTotalTurnos] = useState(0);
  const [lastPageNiveles, setLastPageNiveles] = useState(1);
  const [lastPageTurnos, setLastPageTurnos] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [buscarAplicado, setBuscarAplicado] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [descargando, setDescargando] = useState<"excel" | "pdf" | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [editingTipo, setEditingTipo] = useState<TipoCatalogo>("nivel");
  const [editingItem, setEditingItem] = useState<FilaCatalogo | null>(null);
  const [formData, setFormData] = useState({
    nombre: "",
    orden: "0",
    estado: "activo" as FilaCatalogo["estado"],
  });

  const permissions = usePermissions("niveles_turnos");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscarAplicado(buscar.trim());
      setPaginaNiveles(1);
      setPaginaTurnos(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [buscar]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [nivelesRespuesta, turnosRespuesta] = await Promise.all([
        nivelService.listar({
          page: paginaNiveles,
          per_page: porPagina,
          buscar: buscarAplicado || undefined,
          estado: filtroEstado || undefined,
        }),
        turnoService.listar({
          page: paginaTurnos,
          per_page: porPagina,
          buscar: buscarAplicado || undefined,
          estado: filtroEstado || undefined,
        }),
      ]);

      setNiveles(
        (nivelesRespuesta.data ?? []).map((nivel) => ({
          id: nivel.id,
          nombre: nivel.nombre,
          orden: nivel.orden,
          estado: nivel.estado,
          uso: nivel.grados_count ?? 0,
          tipo: "nivel" as const,
        })),
      );
      setTurnos(
        (turnosRespuesta.data ?? []).map((turno) => ({
          id: turno.id,
          nombre: turno.nombre,
          orden: turno.orden,
          estado: turno.estado,
          uso: turno.secciones_count ?? 0,
          tipo: "turno" as const,
        })),
      );
      setResumenNiveles(nivelesRespuesta.resumen ?? resumenVacio());
      setResumenTurnos(turnosRespuesta.resumen ?? resumenVacio());
      setTotalNiveles(nivelesRespuesta.total ?? 0);
      setTotalTurnos(turnosRespuesta.total ?? 0);
      setLastPageNiveles(nivelesRespuesta.last_page ?? 1);
      setLastPageTurnos(turnosRespuesta.last_page ?? 1);

      if (paginaNiveles > (nivelesRespuesta.last_page ?? 1)) {
        setPaginaNiveles(nivelesRespuesta.last_page ?? 1);
      }
      if (paginaTurnos > (turnosRespuesta.last_page ?? 1)) {
        setPaginaTurnos(turnosRespuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudieron cargar los niveles y turnos");
    } finally {
      setLoading(false);
    }
  }, [
    paginaNiveles,
    paginaTurnos,
    porPagina,
    buscarAplicado,
    filtroEstado,
    handleError,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = () => {
    setEditingTipo(tab);
    setEditingItem(null);
    setFormData({
      nombre: "",
      orden: "0",
      estado: "activo",
    });
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handleEdit = (fila: FilaCatalogo) => {
    setEditingTipo(fila.tipo);
    setEditingItem(fila);
    setFormData({
      nombre: fila.nombre,
      orden: String(fila.orden),
      estado: fila.estado,
    });
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nombre.trim()) {
      setError(
        `Indica el nombre del ${editingTipo === "nivel" ? "nivel" : "turno"}.`,
      );
      return;
    }

    const orden = Number(formData.orden);

    if (!Number.isInteger(orden) || orden < 0) {
      setError("El orden debe ser un número entero mayor o igual a 0.");
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      const datos: DatosCatalogo = {
        nombre: formData.nombre.trim(),
        orden,
        estado: formData.estado,
      };

      if (editingItem) {
        if (editingTipo === "nivel") {
          const respuesta = await nivelService.actualizar(
            editingItem.id,
            datos,
          );
          handleSuccess(respuesta.message || "Nivel actualizado.");
        } else {
          const respuesta = await turnoService.actualizar(
            editingItem.id,
            datos,
          );
          handleSuccess(respuesta.message || "Turno actualizado.");
        }
      } else if (editingTipo === "nivel") {
        const respuesta = await nivelService.crear(datos);
        handleSuccess(respuesta.message || "Nivel creado.");
      } else {
        const respuesta = await turnoService.crear(datos);
        handleSuccess(respuesta.message || "Turno creado.");
      }

      setIsOpen(false);
      setEditingItem(null);
      await fetchData();
    } catch (err) {
      handleError(
        err,
        `No se pudo guardar el ${editingTipo === "nivel" ? "nivel" : "turno"}.`,
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarEstado = async (fila: FilaCatalogo) => {
    const nuevoEstado = fila.estado === "activo" ? "inactivo" : "activo";
    const etiqueta = fila.tipo === "nivel" ? "nivel" : "turno";

    if (
      !confirm(
        `¿${nuevoEstado === "activo" ? "Activar" : "Desactivar"} el ${etiqueta} "${fila.nombre}"?`,
      )
    ) {
      return;
    }

    try {
      const datos: DatosCatalogo = {
        nombre: fila.nombre,
        orden: fila.orden,
        estado: nuevoEstado,
      };

      const respuesta =
        fila.tipo === "nivel"
          ? await nivelService.actualizar(fila.id, datos)
          : await turnoService.actualizar(fila.id, datos);

      handleSuccess(respuesta.message || "Estado actualizado.");
      await fetchData();
    } catch (err) {
      handleError(
        err,
        `No se pudo cambiar el estado del ${fila.tipo === "nivel" ? "nivel" : "turno"}.`,
      );
    }
  };

  const handleEliminar = async (fila: FilaCatalogo) => {
    const etiqueta = fila.tipo === "nivel" ? "nivel" : "turno";

    if (
      !confirm(
        `¿Eliminar el ${etiqueta} "${fila.nombre}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    try {
      const respuesta =
        fila.tipo === "nivel"
          ? await nivelService.eliminar(fila.id)
          : await turnoService.eliminar(fila.id);
      handleSuccess(respuesta.message || "Registro eliminado.");
      await fetchData();
    } catch (err) {
      handleError(
        err,
        `No se pudo eliminar el ${fila.tipo === "nivel" ? "nivel" : "turno"}.`,
      );
    }
  };

  const handleReporte = async (tipo: "excel" | "pdf") => {
    try {
      setDescargando(tipo);
      const blob =
        tipo === "excel"
          ? await nivelesTurnosService.exportarExcel()
          : await nivelesTurnosService.exportarPdf();

      descargarBlob(
        blob,
        tipo === "excel" ? "niveles-turnos.xlsx" : "niveles-turnos.pdf",
      );
      handleSuccess(`Reporte ${tipo.toUpperCase()} generado.`);
    } catch (err) {
      handleError(err, "No se pudo generar el reporte.");
    } finally {
      setDescargando(null);
    }
  };

  const limpiarFiltros = () => {
    setBuscar("");
    setFiltroEstado("");
    setPaginaNiveles(1);
    setPaginaTurnos(1);
  };

  const filasVisibles = tab === "nivel" ? niveles : turnos;
  const totalVisible = tab === "nivel" ? totalNiveles : totalTurnos;
  const paginaVisible = tab === "nivel" ? paginaNiveles : paginaTurnos;
  const lastPageVisible =
    tab === "nivel" ? lastPageNiveles : lastPageTurnos;

  const columnas = [
    {
      key: "nombre",
      label: tab === "nivel" ? "Nivel" : "Turno",
      render: (_value: unknown, fila: FilaCatalogo) => (
        <span className="font-semibold text-gray-900">
          {capitalizar(fila.nombre)}
        </span>
      ),
    },
    {
      key: "orden",
      label: "Orden",
      render: (_value: unknown, fila: FilaCatalogo) => (
        <span className="text-gray-700">{fila.orden}</span>
      ),
    },
    {
      key: "uso",
      label: tab === "nivel" ? "Grados" : "Secciones",
      render: (_value: unknown, fila: FilaCatalogo) => (
        <span className="font-medium text-gray-800">{fila.uso}</span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, fila: FilaCatalogo) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(fila.estado)}`}
        >
          {fila.estado === "activo" ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  const editingUso = editingItem?.uso ?? 0;
  const bloqueado = editingUso > 0;
  const etiquetaTipo = editingTipo === "nivel" ? "nivel" : "turno";

  return (
    <PermissionGuard
      requiredPermissions={["niveles_turnos.view"]}
      fallback={
        <div className="p-6">
          <Alert
            type="error"
            message="No tiene permisos para acceder a esta página."
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Niveles y turnos
            </h1>
            <p className="mt-2 text-gray-600">
              Catálogos académicos usados en grados, secciones y matrículas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => handleReporte("excel")}
              isLoading={descargando === "excel"}
              disabled={descargando !== null}
            >
              Excel
            </Button>
            <Button
              variant="outline"
              onClick={() => handleReporte("pdf")}
              isLoading={descargando === "pdf"}
              disabled={descargando !== null}
            >
              PDF
            </Button>
            {permissions.canCreate && (
              <Button variant="primary" onClick={handleCreate}>
                + Nuevo {tab === "nivel" ? "nivel" : "turno"}
              </Button>
            )}
          </div>
        </div>

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        {error && !isOpen && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Niveles activos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumenNiveles.activos}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              de {resumenNiveles.total} registrados
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Niveles inactivos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumenNiveles.inactivos}
            </p>
            <p className="mt-1 text-sm text-gray-500">Fuera de uso</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Turnos activos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumenTurnos.activos}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              de {resumenTurnos.total} registrados
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Turnos inactivos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumenTurnos.inactivos}
            </p>
            <p className="mt-1 text-sm text-gray-500">Fuera de uso</p>
          </Card>
        </div>

        <Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
            <Input
              placeholder="Buscar nivel o turno..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              aria-label="Buscar nivel o turno"
            />
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  setPaginaNiveles(1);
                  setPaginaTurnos(1);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                <option value="">Todos los estados</option>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>
            <Button variant="ghost" onClick={limpiarFiltros}>
              Limpiar
            </Button>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            {totalVisible === 0
              ? `No hay ${tab === "nivel" ? "niveles" : "turnos"} que coincidan con los filtros.`
              : `Mostrando ${filasVisibles.length} de ${totalVisible} ${tab === "nivel" ? "niveles" : "turnos"}.`}
          </div>
        </Card>

        <Card padding="none">
          <div className="border-b border-gray-200 px-4 pt-4">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setTab("nivel")}
                className={`rounded-t-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === "nivel"
                    ? "border-b-2 border-[#04ADBF] text-[#04ADBF]"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Niveles
              </button>
              <button
                type="button"
                onClick={() => setTab("turno")}
                className={`rounded-t-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === "turno"
                    ? "border-b-2 border-[#04ADBF] text-[#04ADBF]"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Turnos
              </button>
            </div>
          </div>

          <Table
            columns={columnas}
            data={filasVisibles}
            loading={loading}
            sortable={false}
            filtrable={false}
            extraActions={
              permissions.canEdit || permissions.canDelete
                ? (fila: FilaCatalogo) => (
                    <div className="flex flex-wrap justify-end gap-2">
                      {permissions.canEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(fila)}
                        >
                          Editar
                        </Button>
                      )}
                      {permissions.canEdit && (
                        <Button
                          variant={
                            fila.estado === "activo" ? "secondary" : "success"
                          }
                          size="sm"
                          onClick={() => handleCambiarEstado(fila)}
                        >
                          {fila.estado === "activo" ? "Desactivar" : "Activar"}
                        </Button>
                      )}
                      {permissions.canDelete && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleEliminar(fila)}
                        >
                          Eliminar
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />
          {totalVisible > 0 && (
            <Pagination
              currentPage={paginaVisible}
              lastPage={lastPageVisible}
              total={totalVisible}
              perPage={porPagina}
              onPageChange={(nuevaPagina) => {
                if (tab === "nivel") {
                  setPaginaNiveles(nuevaPagina);
                } else {
                  setPaginaTurnos(nuevaPagina);
                }
              }}
              onPerPageChange={(nuevoPorPagina) => {
                setPorPagina(nuevoPorPagina);
                setPaginaNiveles(1);
                setPaginaTurnos(1);
              }}
            />
          )}
        </Card>

        <Modal
          isOpen={isOpen}
          onClose={() => {
            setIsOpen(false);
            setEditingItem(null);
            setError(null);
          }}
          title={
            editingItem
              ? `Editar ${etiquetaTipo}`
              : `Nuevo ${etiquetaTipo}`
          }
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            <Input
              label={`Nombre del ${etiquetaTipo}`}
              value={formData.nombre}
              onChange={(e) =>
                setFormData({ ...formData, nombre: e.target.value })
              }
              placeholder={
                editingTipo === "nivel" ? "Ej: primaria" : "Ej: Mañana"
              }
              required
              disabled={bloqueado}
              helperText={
                bloqueado
                  ? `No se puede cambiar el nombre porque tiene ${editingTipo === "nivel" ? "grados asociados" : "secciones asociadas"}.`
                  : undefined
              }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Orden"
                type="number"
                min={0}
                value={formData.orden}
                onChange={(e) =>
                  setFormData({ ...formData, orden: e.target.value })
                }
                helperText="Menor número aparece primero."
              />
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Estado
                </label>
                <select
                  value={formData.estado}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      estado: e.target.value as FilaCatalogo["estado"],
                    })
                  }
                  disabled={bloqueado}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50 disabled:bg-gray-100 disabled:text-gray-500"
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
                {bloqueado && (
                  <p className="mt-1 text-sm text-gray-500">
                    No se puede desactivar mientras tenga{" "}
                    {editingTipo === "nivel"
                      ? "grados asociados"
                      : "secciones asociadas"}.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setEditingItem(null);
                  setError(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                type="submit"
                isLoading={guardando}
                disabled={guardando}
              >
                {editingItem ? "Guardar cambios" : `Crear ${etiquetaTipo}`}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
