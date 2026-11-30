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
  institucionService,
  type DatosInstitucion,
  type ResumenInstituciones,
} from "@/src/lib/services";
import { descargarBlob } from "@/src/lib/utils";
import { UserRole } from "@/src/types";
import { Institucion } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";

const ESTADOS: Array<{
  value: Institucion["estado"];
  label: string;
}> = [
  { value: "activo", label: "Activo" },
  { value: "inactivo", label: "Inactivo" },
];

const claseEstado = (estado: Institucion["estado"]) =>
  estado === "activo"
    ? "bg-green-100 text-green-800"
    : "bg-gray-100 text-gray-700";

const etiquetaEstado = (estado: Institucion["estado"]) =>
  estado === "activo" ? "Activo" : "Inactivo";

const formularioVacio = (esPrincipal = false): DatosInstitucion => ({
  nombre: "",
  siglas: "",
  codigo_modular: "",
  ruc: "",
  direccion: "",
  telefono: "",
  email: "",
  web: "",
  director: "",
  nivel: "",
  estado: "activo",
  es_principal: esPrincipal,
});

export default function InstitucionesPage() {
  const [instituciones, setInstituciones] = useState<Institucion[]>([]);
  const [resumen, setResumen] = useState<ResumenInstituciones>({
    total: 0,
    activas: 0,
    inactivas: 0,
    principal: null,
    principal_id: null,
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
  const [editingItem, setEditingItem] = useState<Institucion | null>(null);
  const [formData, setFormData] = useState<DatosInstitucion>(
    formularioVacio(false),
  );

  const permissions = usePermissions("instituciones");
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
      const respuesta = await institucionService.listar({
        page: pagina,
        per_page: porPagina,
        buscar: buscarAplicado || undefined,
        estado: filtroEstado || undefined,
      });

      setInstituciones(respuesta.data ?? []);
      setTotal(respuesta.total ?? 0);
      setUltimaPagina(respuesta.last_page ?? 1);
      if (respuesta.resumen) {
        setResumen(respuesta.resumen);
      }

      if (pagina > (respuesta.last_page ?? 1)) {
        setPagina(respuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudieron cargar las instituciones");
    } finally {
      setLoading(false);
    }
  }, [pagina, porPagina, buscarAplicado, filtroEstado, handleError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = () => {
    setEditingItem(null);
    setFormData(formularioVacio(resumen.principal_id === null));
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handleEdit = (item: Institucion) => {
    setEditingItem(item);
    setFormData({
      nombre: item.nombre,
      siglas: item.siglas ?? "",
      codigo_modular: item.codigo_modular ?? "",
      ruc: item.ruc ?? "",
      direccion: item.direccion ?? "",
      telefono: item.telefono ?? "",
      email: item.email ?? "",
      web: item.web ?? "",
      director: item.director ?? "",
      nivel: item.nivel ?? "",
      estado: item.estado,
      es_principal: item.es_principal,
    });
    setError(null);
    setSuccess(null);
    setIsOpen(true);
  };

  const handlePrincipalChange = (checked: boolean) => {
    setFormData((actual) => ({
      ...actual,
      es_principal: checked,
      estado: checked ? "activo" : actual.estado,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nombre.trim()) {
      setError("Indica el nombre de la institución.");
      return;
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError("El correo electrónico no es válido.");
      return;
    }

    if (formData.ruc && !/^\d{11}$/.test(formData.ruc)) {
      setError("El RUC debe tener 11 dígitos.");
      return;
    }

    if (
      formData.es_principal &&
      formData.estado === "inactivo"
    ) {
      setError("La institución principal debe estar activa.");
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      const datos: DatosInstitucion = {
        nombre: formData.nombre.trim(),
        siglas: formData.siglas?.trim() || null,
        codigo_modular: formData.codigo_modular?.trim() || null,
        ruc: formData.ruc?.trim() || null,
        direccion: formData.direccion?.trim() || null,
        telefono: formData.telefono?.trim() || null,
        email: formData.email?.trim() || null,
        web: formData.web?.trim() || null,
        director: formData.director?.trim() || null,
        nivel: formData.nivel?.trim() || null,
        estado: formData.estado,
        es_principal: Boolean(formData.es_principal),
      };

      if (editingItem) {
        const respuesta = await institucionService.actualizar(
          editingItem.id,
          datos,
        );
        handleSuccess(respuesta.message || "Institución actualizada.");
      } else {
        const respuesta = await institucionService.crear(datos);
        handleSuccess(respuesta.message || "Institución creada.");
      }

      setIsOpen(false);
      setEditingItem(null);

      if (!editingItem && pagina !== 1) {
        setPagina(1);
        return;
      }

      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo guardar la institución.");
    } finally {
      setGuardando(false);
    }
  };

  const handleMarcarPrincipal = async (item: Institucion) => {
    const actual = resumen.principal;

    if (
      !confirm(
        `¿Marcar "${item.nombre}" como institución principal?` +
          (actual && actual !== item.nombre
            ? ` "${actual}" dejará de ser la principal.`
            : ""),
      )
    ) {
      return;
    }

    try {
      const respuesta = await institucionService.marcarPrincipal(item.id);
      handleSuccess(respuesta.message || "Institución principal actualizada.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar la institución principal.");
    }
  };

  const handleCambiarEstado = async (
    item: Institucion,
    estado: Institucion["estado"],
  ) => {
    const mensaje =
      estado === "inactivo"
        ? `¿Desactivar "${item.nombre}"? No se podrá usar como institución principal ni aparecerá como activa.`
        : `¿Activar "${item.nombre}"?`;

    if (!confirm(mensaje)) {
      return;
    }

    try {
      const respuesta = await institucionService.cambiarEstado(item.id, estado);
      handleSuccess(respuesta.message || "Estado actualizado.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado de la institución.");
    }
  };

  const handleEliminar = async (item: Institucion) => {
    if (
      !confirm(
        `¿Eliminar la institución "${item.nombre}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await institucionService.eliminar(item.id);
      handleSuccess(respuesta.message || "Institución eliminada.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo eliminar la institución.");
    }
  };

  const handleReporte = async (tipo: "excel" | "pdf") => {
    try {
      setDescargando(tipo);
      const blob =
        tipo === "excel"
          ? await institucionService.exportarExcel()
          : await institucionService.exportarPdf();

      descargarBlob(
        blob,
        tipo === "excel" ? "instituciones.xlsx" : "instituciones.pdf",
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
      key: "nombre",
      label: "Institución",
      render: (_value: unknown, item: Institucion) => (
        <div className="max-w-xs">
          <p className="font-semibold text-gray-900 break-words">
            {item.nombre}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {item.siglas && (
              <span className="text-xs text-gray-500">{item.siglas}</span>
            )}
            {item.es_principal && (
              <span className="inline-flex rounded-full bg-[#04ADBF]/10 px-2 py-0.5 text-xs font-semibold text-[#04ADBF]">
                Principal
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "codigo_modular",
      label: "Código modular",
      render: (_value: unknown, item: Institucion) => (
        <span className="text-gray-700">{item.codigo_modular ?? "—"}</span>
      ),
    },
    {
      key: "director",
      label: "Director",
      render: (_value: unknown, item: Institucion) => (
        <span className="text-gray-700">{item.director ?? "—"}</span>
      ),
    },
    {
      key: "email",
      label: "Contacto",
      render: (_value: unknown, item: Institucion) => (
        <div className="max-w-xs text-sm">
          <p className="truncate text-gray-700">{item.email ?? "—"}</p>
          {item.telefono && (
            <p className="text-xs text-gray-500">{item.telefono}</p>
          )}
        </div>
      ),
    },
    {
      key: "nivel",
      label: "Nivel",
      render: (_value: unknown, item: Institucion) => (
        <span className="text-gray-700">{item.nivel ?? "—"}</span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, item: Institucion) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(item.estado)}`}
        >
          {etiquetaEstado(item.estado)}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["instituciones.view"]}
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
            <h1 className="text-2xl font-bold text-gray-800">Instituciones</h1>
            <p className="mt-2 text-gray-600">
              Datos de la institución educativa y su configuración general.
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
                + Nueva institución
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
              Instituciones
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.total}
            </p>
            <p className="mt-1 text-sm text-gray-500">Registradas</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Principal
            </p>
            <p className="mt-2 text-lg font-bold text-[#04ADBF] break-words">
              {resumen.principal ?? "Sin principal"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {resumen.principal
                ? "Institución activa del sistema"
                : "Marca una institución como principal"}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Activas
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.activas}
            </p>
            <p className="mt-1 text-sm text-gray-500">Disponibles</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Inactivas
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.inactivas}
            </p>
            <p className="mt-1 text-sm text-gray-500">Fuera de uso</p>
          </Card>
        </div>

        <Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
            <Input
              placeholder="Buscar por nombre, siglas, código, RUC o director..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              aria-label="Buscar institución"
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
              ? "No hay instituciones que coincidan con los filtros."
              : `Mostrando ${instituciones.length} de ${total} instituciones.`}
          </div>
        </Card>

        <Card padding="none">
          <Table
            columns={columns}
            data={instituciones}
            loading={loading}
            sortable={false}
            filtrable={false}
            extraActions={
              permissions.canEdit || permissions.canDelete
                ? (item: Institucion) => (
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
                      {permissions.canEdit &&
                        item.estado === "activo" &&
                        !item.es_principal && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMarcarPrincipal(item)}
                          >
                            Hacer principal
                          </Button>
                        )}
                      {permissions.canEdit && !item.es_principal && (
                        <Button
                          variant={item.estado === "activo" ? "secondary" : "success"}
                          size="sm"
                          onClick={() =>
                            handleCambiarEstado(
                              item,
                              item.estado === "activo" ? "inactivo" : "activo",
                            )
                          }
                        >
                          {item.estado === "activo" ? "Desactivar" : "Activar"}
                        </Button>
                      )}
                      {permissions.canDelete && !item.es_principal && (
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
            editingItem
              ? `Editar institución`
              : "Nueva institución"
          }
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nombre"
                value={formData.nombre}
                onChange={(e) =>
                  setFormData({ ...formData, nombre: e.target.value })
                }
                placeholder="I.E. N° 51006 Túpac Amaru"
                required
              />
              <Input
                label="Siglas"
                value={formData.siglas ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, siglas: e.target.value })
                }
                placeholder="I.E. 51006"
                maxLength={30}
              />
              <Input
                label="Código modular"
                value={formData.codigo_modular ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, codigo_modular: e.target.value })
                }
                placeholder="Opcional"
                maxLength={20}
              />
              <Input
                label="RUC"
                value={formData.ruc ?? ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ruc: e.target.value.replace(/\D/g, "").slice(0, 11),
                  })
                }
                placeholder="11 dígitos"
                inputMode="numeric"
                maxLength={11}
              />
              <Input
                label="Director"
                value={formData.director ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, director: e.target.value })
                }
                placeholder="Nombre del director"
              />
              <Input
                label="Nivel"
                value={formData.nivel ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, nivel: e.target.value })
                }
                placeholder="Primaria y Secundaria"
              />
              <Input
                label="Email"
                type="email"
                value={formData.email ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="contacto@colegio.pe"
              />
              <Input
                label="Teléfono"
                value={formData.telefono ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, telefono: e.target.value })
                }
                placeholder="Opcional"
                maxLength={30}
              />
              <Input
                label="Web"
                value={formData.web ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, web: e.target.value })
                }
                placeholder="https://..."
                maxLength={150}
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
                      estado: e.target.value as Institucion["estado"],
                    })
                  }
                  disabled={Boolean(formData.es_principal)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50 disabled:bg-gray-100 disabled:text-gray-500"
                >
                  {ESTADOS.map((estado) => (
                    <option key={estado.value} value={estado.value}>
                      {estado.label}
                    </option>
                  ))}
                </select>
                {formData.es_principal && (
                  <p className="mt-1 text-sm text-gray-500">
                    La institución principal debe estar activa.
                  </p>
                )}
              </div>
            </div>

            <Input
              label="Dirección"
              value={formData.direccion ?? ""}
              onChange={(e) =>
                setFormData({ ...formData, direccion: e.target.value })
              }
              placeholder="Dirección de la institución"
              maxLength={255}
            />

            <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3">
              <input
                type="checkbox"
                checked={Boolean(formData.es_principal)}
                onChange={(e) => handlePrincipalChange(e.target.checked)}
                disabled={Boolean(editingItem?.es_principal)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-[#04ADBF] focus:ring-[#04ADBF]"
              />
              <span>
                <span className="block text-sm font-semibold text-gray-800">
                  Institución principal
                </span>
                <span className="block text-sm text-gray-500">
                  {editingItem?.es_principal
                    ? "Para cambiar la principal, marca otra institución como principal desde la tabla."
                    : "Solo puede haber una institución principal. Al marcarla, la actual dejará de serlo."}
                </span>
              </span>
            </label>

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
                {editingItem ? "Guardar cambios" : "Crear institución"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
