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
  gestionEducativaService,
  type ResumenGestionEducativa,
} from "@/src/lib/services";
import { descargarBlob } from "@/src/lib/utils";
import { UserRole } from "@/src/types";
import { AnioEscolar } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";

const ESTADOS: Array<{
  value: AnioEscolar["estado"];
  label: string;
}> = [
  { value: "planificacion", label: "Planificación" },
  { value: "abierto", label: "Abierto" },
  { value: "cerrado", label: "Cerrado" },
];

const etiquetaEstado = (estado: AnioEscolar["estado"]) =>
  ESTADOS.find((item) => item.value === estado)?.label ?? estado;

const claseEstado = (estado: AnioEscolar["estado"]) => {
  if (estado === "abierto") {
    return "bg-green-100 text-green-800";
  }
  if (estado === "cerrado") {
    return "bg-gray-100 text-gray-700";
  }
  return "bg-amber-100 text-amber-800";
};

const formatearFecha = (fecha: string | null) => {
  if (!fecha) return "—";
  const [anio, mes, dia] = fecha.split("T")[0].split("-");
  return `${dia}/${mes}/${anio}`;
};

export default function GestionEducativaPage() {
  const [anios, setAnios] = useState<AnioEscolar[]>([]);
  const [resumen, setResumen] = useState<ResumenGestionEducativa>({
    total: 0,
    ultimo_anio: new Date().getFullYear(),
    abierto: null,
    abierto_id: null,
    matriculados: 0,
    periodos: 0,
  });
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [total, setTotal] = useState(0);
  const [ultimaPagina, setUltimaPagina] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [buscarAplicado, setBuscarAplicado] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [descargando, setDescargando] = useState<"excel" | "pdf" | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AnioEscolar | null>(null);
  const [formData, setFormData] = useState({
    anio: "",
    fecha_inicio: "",
    fecha_fin: "",
  });

  const permissions = usePermissions("gestion_educativa");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscarAplicado(buscar.trim());
      setPagina(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [buscar]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const respuesta = await gestionEducativaService.listar({
        page: pagina,
        per_page: porPagina,
        buscar: buscarAplicado || undefined,
        estado: filtroEstado || undefined,
      });

      setAnios(respuesta.data ?? []);
      setTotal(respuesta.total ?? 0);
      setUltimaPagina(respuesta.last_page ?? 1);
      if (respuesta.resumen) {
        setResumen(respuesta.resumen);
      }

      if (pagina > (respuesta.last_page ?? 1)) {
        setPagina(respuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudo cargar la gestión educativa");
    } finally {
      setLoading(false);
    }
  }, [pagina, porPagina, buscarAplicado, filtroEstado, handleError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const anioBloqueado = Boolean(
    editingItem &&
      ((editingItem.matriculas_count ?? 0) > 0 ||
        (editingItem.periodos_count ?? 0) > 0),
  );

  const handleCreate = () => {
    const anioActual = new Date().getFullYear();
    const siguiente =
      resumen.total === 0
        ? anioActual
        : Math.max(resumen.ultimo_anio + 1, anioActual);

    setEditingItem(null);
    setFormData({
      anio: String(siguiente),
      fecha_inicio: `${siguiente}-03-01`,
      fecha_fin: `${siguiente}-12-31`,
    });
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handleEdit = (item: AnioEscolar) => {
    setEditingItem(item);
    setFormData({
      anio: String(item.anio),
      fecha_inicio: item.fecha_inicio?.split("T")[0] ?? `${item.anio}-03-01`,
      fecha_fin: item.fecha_fin?.split("T")[0] ?? `${item.anio}-12-31`,
    });
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handleAnioChange = (value: string) => {
    setFormData((actual) => {
      if (editingItem) {
        return { ...actual, anio: value };
      }

      const anioNumero = Number(value);

      if (
        !Number.isInteger(anioNumero) ||
        anioNumero < 2000 ||
        anioNumero > 2100
      ) {
        return { ...actual, anio: value };
      }

      const inicioEraPredeterminado =
        actual.fecha_inicio === `${actual.anio}-03-01`;
      const finEraPredeterminado = actual.fecha_fin === `${actual.anio}-12-31`;

      return {
        anio: value,
        fecha_inicio: inicioEraPredeterminado
          ? `${anioNumero}-03-01`
          : actual.fecha_inicio,
        fecha_fin: finEraPredeterminado
          ? `${anioNumero}-12-31`
          : actual.fecha_fin,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const anioNumero = Number(formData.anio);

    if (
      !Number.isInteger(anioNumero) ||
      anioNumero < 2000 ||
      anioNumero > 2100
    ) {
      setError("Ingresa un año entre 2000 y 2100.");
      return;
    }

    if (!formData.fecha_inicio || !formData.fecha_fin) {
      setError("Completa la fecha de inicio y la fecha de fin.");
      return;
    }

    if (formData.fecha_fin < formData.fecha_inicio) {
      setError("La fecha de fin debe ser igual o posterior a la fecha de inicio.");
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      const datos = {
        anio: anioNumero,
        fecha_inicio: formData.fecha_inicio,
        fecha_fin: formData.fecha_fin,
      };

      if (editingItem) {
        const respuesta = await gestionEducativaService.actualizar(
          editingItem.id,
          datos,
        );
        handleSuccess(respuesta.message || "Año escolar actualizado.");
      } else {
        const respuesta = await gestionEducativaService.crear(datos);
        handleSuccess(respuesta.message || "Año escolar creado.");
      }

      setIsOpen(false);
      setEditingItem(null);

      if (!editingItem && pagina !== 1) {
        setPagina(1);
        return;
      }

      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo guardar el año escolar.");
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarEstado = async (
    item: AnioEscolar,
    estado: AnioEscolar["estado"],
  ) => {
    const mensaje =
      estado === "abierto"
        ? `¿Activar el año ${item.anio}?` +
          (resumen.abierto && resumen.abierto !== item.anio
            ? ` El año ${resumen.abierto} quedará cerrado y no admitirá nuevas matrículas.`
            : " Será el año vigente para nuevas matrículas.")
        : `¿Cerrar el año ${item.anio}? No admitirá nuevas matrículas. Los datos existentes se conservan.`;

    if (!confirm(mensaje)) {
      return;
    }

    try {
      const respuesta = await gestionEducativaService.cambiarEstado(
        item.id,
        estado,
      );
      handleSuccess(respuesta.message || "Estado actualizado.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado del año escolar.");
    }
  };

  const handleEliminar = async (item: AnioEscolar) => {
    if ((item.matriculas_count ?? 0) > 0) {
      setError(
        "No se puede eliminar el año porque tiene matrículas registradas.",
      );
      return;
    }

    if ((item.periodos_count ?? 0) > 0) {
      setError(
        "No se puede eliminar el año porque tiene períodos académicos. Elimina primero los períodos.",
      );
      return;
    }

    if (
      !confirm(
        `¿Eliminar el año ${item.anio}? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await gestionEducativaService.eliminar(item.id);
      handleSuccess(respuesta.message || "Año escolar eliminado.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo eliminar el año escolar.");
    }
  };

  const handleReporte = async (tipo: "excel" | "pdf") => {
    try {
      setDescargando(tipo);
      const blob =
        tipo === "excel"
          ? await gestionEducativaService.exportarExcel()
          : await gestionEducativaService.exportarPdf();

      descargarBlob(
        blob,
        tipo === "excel" ? "gestion-educativa.xlsx" : "gestion-educativa.pdf",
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
    setPagina(1);
  };

  const columns = [
    {
      key: "anio",
      label: "Año",
      render: (_value: unknown, item: AnioEscolar) => (
        <span className="font-semibold text-gray-900">{item.anio}</span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, item: AnioEscolar) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(item.estado)}`}
        >
          {etiquetaEstado(item.estado)}
        </span>
      ),
    },
    {
      key: "fecha_inicio",
      label: "Período",
      render: (_value: unknown, item: AnioEscolar) => (
        <span className="text-gray-700">
          {formatearFecha(item.fecha_inicio)} — {formatearFecha(item.fecha_fin)}
        </span>
      ),
    },
    {
      key: "matriculados_count",
      label: "Matriculados",
      render: (_value: unknown, item: AnioEscolar) => (
        <span>
          <span className="font-semibold text-gray-900">
            {item.matriculados_count ?? 0}
          </span>
          <span className="text-gray-400">
            {" / "}
            {item.matriculas_count ?? 0}
          </span>
        </span>
      ),
    },
    {
      key: "secciones_count",
      label: "Secciones",
      render: (_value: unknown, item: AnioEscolar) => (
        <span className="font-medium text-gray-800">
          {item.secciones_count ?? 0}
        </span>
      ),
    },
    {
      key: "periodos_count",
      label: "Períodos",
      render: (_value: unknown, item: AnioEscolar) => (
        <span className="font-medium text-gray-800">
          {item.periodos_count ?? 0}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["gestion_educativa.view"]}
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
              Gestión educativa
            </h1>
            <p className="mt-2 text-gray-600">
              Administra los años escolares, su estado y la información
              asociada.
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
                + Nuevo año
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
              Años registrados
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.total}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Último año: {resumen.ultimo_anio}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Año vigente
            </p>
            <p className="mt-2 text-2xl font-bold text-[#04ADBF]">
              {resumen.abierto ?? "Sin abrir"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {resumen.abierto
                ? "Admite nuevas matrículas"
                : "Activa un año para matricular"}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Matriculados
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.abierto ? resumen.matriculados : "—"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {resumen.abierto ? "En el año vigente" : "Sin año vigente"}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Períodos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.abierto ? resumen.periodos : "—"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {resumen.abierto ? "Del año vigente" : "Sin año vigente"}
            </p>
          </Card>
        </div>

        <Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
            <Input
              placeholder="Buscar por año..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              aria-label="Buscar año escolar"
            />
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  setPagina(1);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map((estado) => (
                  <option key={estado.value} value={estado.value}>
                    {estado.label}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="ghost" onClick={limpiarFiltros}>
              Limpiar
            </Button>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            {total === 0
              ? "No hay años escolares que coincidan con los filtros."
              : `Mostrando ${anios.length} de ${total} años escolares.`}
          </div>
        </Card>

        <Card padding="none">
          <Table
            columns={columns}
            data={anios}
            loading={loading}
            sortable={false}
            filtrable={false}
            extraActions={
              permissions.canEdit || permissions.canDelete
                ? (item: AnioEscolar) => (
                    <div className="flex flex-wrap justify-end gap-2">
                      {permissions.canEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(item)}
                        >
                          Editar
                        </Button>
                      )}
                      {permissions.canEdit && item.estado !== "abierto" && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleCambiarEstado(item, "abierto")}
                        >
                          Activar
                        </Button>
                      )}
                      {permissions.canEdit && item.estado === "abierto" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCambiarEstado(item, "cerrado")}
                        >
                          Cerrar
                        </Button>
                      )}
                      {permissions.canDelete && item.estado !== "abierto" && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleEliminar(item)}
                        >
                          Eliminar
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />
          {total > 0 && (
            <Pagination
              currentPage={pagina}
              lastPage={ultimaPagina}
              total={total}
              perPage={porPagina}
              onPageChange={setPagina}
              onPerPageChange={(nuevoPorPagina) => {
                setPorPagina(nuevoPorPagina);
                setPagina(1);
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
            editingItem ? `Editar año ${editingItem.anio}` : "Nuevo año escolar"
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
              label="Año escolar"
              type="number"
              min={2000}
              max={2100}
              value={formData.anio}
              onChange={(e) => handleAnioChange(e.target.value)}
              required
              disabled={anioBloqueado}
              helperText={
                anioBloqueado
                  ? "El año no se puede cambiar porque ya tiene matrículas o períodos asociados."
                  : editingItem
                    ? "Puedes corregir el año mientras no tenga datos asociados."
                    : "Se creará en estado Planificación."
              }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Fecha de inicio"
                type="date"
                value={formData.fecha_inicio}
                onChange={(e) =>
                  setFormData({ ...formData, fecha_inicio: e.target.value })
                }
                required
              />
              <Input
                label="Fecha de fin"
                type="date"
                value={formData.fecha_fin}
                onChange={(e) =>
                  setFormData({ ...formData, fecha_fin: e.target.value })
                }
                required
              />
            </div>

            {!editingItem && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
                El año se crea en <strong>planificación</strong>. Actívalo
                cuando esté listo para recibir matrículas.
              </div>
            )}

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
                {editingItem ? "Guardar cambios" : "Crear año"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
