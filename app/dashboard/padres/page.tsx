"use client";

import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Table,
  Pagination,
  CredencialTemporalModal,
} from "@/src/components/ui";
import { padreService, userManagementService } from "@/src/lib/services";
import { Padre, Estudiante } from "@/src/types/models";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { useModalState } from "@/src/hooks/useModalState";
import { usePagination } from "@/src/hooks/usePagination";
import { useFilteredData } from "@/src/hooks/useFilteredData";
import { useRestablecerPassword } from "@/src/hooks/useRestablecerPassword";
import { PermissionGuard } from "@/src/components/auth";
import { usePermissions } from "@/src/hooks/usePermissions";

const ETIQUETA_PARENTESCO: Record<string, string> = {
  padre: "Padre",
  madre: "Madre",
  apoderado: "Apoderado",
  tutor: "Tutor",
};

export default function PadresPage() {
  const [padres, setPadres] = useState<Padre[]>([]);
  const [loading, setLoading] = useState(true);
  const {
    credencial: credencialPassword,
    cargando: restableciendoCargando,
    error: errorRestablecer,
    restablecer: restablecerPassword,
    cerrar: cerrarCredencial,
  } = useRestablecerPassword();
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<Padre | null>(null);

  // Estados para gestión de estudiantes
  const [isEstudiantesModalOpen, setIsEstudiantesModalOpen] = useState(false);
  const [padreSeleccionado, setPadreSeleccionado] = useState<Padre | null>(
    null,
  );
  const [estudiantesDisponibles, setEstudiantesDisponibles] = useState<
    Estudiante[]
  >([]);
  const [loadingEstudiantes, setLoadingEstudiantes] = useState(false);
  const [busquedaDisponibles, setBusquedaDisponibles] = useState("");
  const [parentescoAsociar, setParentescoAsociar] = useState<
    "padre" | "madre" | "apoderado" | "tutor"
  >("apoderado");
  const [confirmaVinculo, setConfirmaVinculo] = useState(false);

  const [formData, setFormData] = useState({
    nombres: "",
    apellido_paterno: "",
    apellido_materno: "",
    telefono: "",
    email: "",
    dni: "",
    direccion: "",
    ocupacion: "",
  });

  // Hooks personalizados
  const permissions = usePermissions("padres");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();
  const { isOpen, editingItem, openCreate, openEdit, close } =
    useModalState<Padre>();
  const pagination = usePagination();
  const { currentPage, perPage, updatePagination } = pagination;
  const {
    filteredData: padresFiltrados,
    searchTerm,
    setSearchTerm,
  } = useFilteredData(padres, (padre, term) => {
    const nombreCompleto =
      `${padre.nombres} ${padre.apellido_paterno} ${padre.apellido_materno}`.toLowerCase();
    const email = padre.email?.toLowerCase() || "";
    const telefono = padre.telefono?.toLowerCase() || "";
    const dni = padre.dni?.toLowerCase() || "";
    return (
      nombreCompleto.includes(term.toLowerCase()) ||
      email.includes(term.toLowerCase()) ||
      telefono.includes(term.toLowerCase()) ||
      dni.includes(term.toLowerCase())
    );
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await padreService.getAll({
        page: currentPage,
        per_page: perPage,
      });

      if (
        data &&
        typeof data === "object" &&
        "data" in data &&
        "current_page" in data
      ) {
        setPadres(data.data);
        updatePagination({
          currentPage: data.current_page,
          totalPages: data.last_page || 1,
          totalItems: data.total || 0,
        });
      } else {
        const padresArray = Array.isArray(data) ? data : [];
        setPadres(padresArray);
      }
    } catch (err) {
      handleError(err, "Error al cargar los padres");
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    perPage,
    updatePagination,
    handleError,
  ]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleCreate = () => {
    setFormData({
      nombres: "",
      apellido_paterno: "",
      apellido_materno: "",
      telefono: "",
      email: "",
      dni: "",
      direccion: "",
      ocupacion: "",
    });
    openCreate();
  };

  const handleView = async (item: Padre) => {
    setViewingItem(item);
    setIsViewModalOpen(true);

    try {
      const fresco = await padreService.getById(item.id);
      setViewingItem(fresco);
    } catch {
      // Si falla la recarga se mantiene la información ya visible.
    }
  };

  const handleEdit = (item: Padre) => {
    setFormData({
      nombres: item.nombres,
      apellido_paterno: item.apellido_paterno,
      apellido_materno: item.apellido_materno,
      telefono: item.telefono || "",
      email: item.email || "",
      dni: item.dni || "",
      direccion: item.direccion || "",
      ocupacion: item.ocupacion || "",
    });
    openEdit(item);
  };

  const handleToggleActivo = async (item: Padre) => {
    if (!item.user_id) {
      setError(
        "Este padre no tiene cuenta de acceso al sistema, no se puede activar ni desactivar.",
      );
      return;
    }

    const estaActivo = item.user?.is_active !== false;

    if (
      !confirm(
        `¿${estaActivo ? "Desactivar" : "Activar"} la cuenta de ${item.nombre_completo || item.nombres}? ` +
          (estaActivo
            ? "No podrá iniciar sesión, pero se mantiene el vínculo con sus hijos."
            : "Podrá volver a iniciar sesión."),
      )
    ) {
      return;
    }

    try {
      await userManagementService.toggleActive(item.user_id);
      handleSuccess(
        `Cuenta ${estaActivo ? "desactivada" : "activada"} correctamente.`,
      );
      fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado de la cuenta");
    }
  };

  const handleRestablecerPassword = async (item: Padre) => {
    if (!item.user_id) {
      setError(
        "Este padre no tiene cuenta de acceso al sistema, no se puede restablecer la contraseña.",
      );
      return;
    }

    if (
      !confirm(
        `¿Restablecer la contraseña de ${item.nombre_completo || item.nombres}? ` +
          "Se generará una clave temporal y se cerrarán sus sesiones abiertas.",
      )
    ) {
      return;
    }

    await restablecerPassword(item.user_id);
  };

  const recargarPadre = async (padreId: number) => {
    const actualizado = await padreService.getById(padreId);
    setPadreSeleccionado(actualizado);
    setPadres((previos) =>
      previos.map((padre) => (padre.id === padreId ? actualizado : padre)),
    );
  };

  const recargarDisponibles = async (padreId: number) => {
    const disponibles = await padreService.getEstudiantesDisponibles(padreId);
    setEstudiantesDisponibles(disponibles);
  };

  const handleGestionarEstudiantes = async (padre: Padre) => {
    setPadreSeleccionado(padre);
    setIsEstudiantesModalOpen(true);
    setBusquedaDisponibles("");
    setParentescoAsociar("apoderado");
    setConfirmaVinculo(false);
    setError(null);
    setLoadingEstudiantes(true);

    try {
      const [fresco, disponibles] = await Promise.all([
        padreService.getById(padre.id),
        padreService.getEstudiantesDisponibles(padre.id),
      ]);

      setPadreSeleccionado(fresco);
      setEstudiantesDisponibles(disponibles);
    } catch (err) {
      handleError(err, "Error al cargar estudiantes disponibles");
    } finally {
      setLoadingEstudiantes(false);
    }
  };

  const handleAsociarEstudiante = async (estudianteId: number) => {
    if (!padreSeleccionado) return;

    if (!confirmaVinculo) {
      setError(
        "Confirma que el estudiante es hijo o representado legal de este apoderado antes de vincularlo.",
      );
      return;
    }

    try {
      const respuesta = await padreService.asociarEstudiante(
        padreSeleccionado.id,
        estudianteId,
        parentescoAsociar,
      );
      handleSuccess(respuesta.message || "Estudiante asociado correctamente");
      setConfirmaVinculo(false);

      await Promise.all([
        recargarPadre(padreSeleccionado.id),
        recargarDisponibles(padreSeleccionado.id),
      ]);
    } catch (err) {
      handleError(err, "Error al asociar estudiante");
    }
  };

  const handleDesasociarEstudiante = async (estudianteId: number) => {
    if (!padreSeleccionado) return;

    if (!confirm("¿Está seguro de desvincular este estudiante?")) return;

    try {
      await padreService.desasociarEstudiante(
        padreSeleccionado.id,
        estudianteId,
      );
      handleSuccess("Estudiante desvinculado correctamente");

      await Promise.all([
        recargarPadre(padreSeleccionado.id),
        recargarDisponibles(padreSeleccionado.id),
      ]);
    } catch (err) {
      handleError(err, "Error al desvincular estudiante");
    }
  };

  const estudiantesDisponiblesFiltrados = useMemo(() => {
    const termino = busquedaDisponibles
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    if (!termino) return estudiantesDisponibles;

    return estudiantesDisponibles.filter((estudiante) => {
      const texto = `${estudiante.nombres} ${estudiante.apellido_paterno} ${estudiante.apellido_materno} ${estudiante.dni ?? ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      return texto.includes(termino);
    });
  }, [estudiantesDisponibles, busquedaDisponibles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const cleanData = {
        nombres: formData.nombres.trim(),
        apellido_paterno: formData.apellido_paterno.trim(),
        apellido_materno: formData.apellido_materno.trim(),
        telefono: formData.telefono.trim(),
        email: formData.email.trim(),
        dni: editingItem ? undefined : formData.dni.trim(),
        direccion: formData.direccion.trim(),
        ocupacion: formData.ocupacion.trim(),
      };

      if (editingItem) {
        await padreService.update(editingItem.id, cleanData);
        handleSuccess("Padre actualizado correctamente");
      } else {
        await padreService.create(cleanData);
        handleSuccess("Padre creado correctamente");
      }

      close();
      fetchData();
    } catch (err) {
      handleError(err, "Error al guardar el padre");
    }
  };

  const columns = [
    { key: "id", label: "ID" },
    {
      key: "nombre_completo",
      label: "Nombre Completo",
      render: (value: unknown, item: Padre) =>
        item.nombre_completo ||
        `${item.apellido_paterno} ${item.apellido_materno}, ${item.nombres}`,
    },
    { key: "telefono", label: "Teléfono" },
    { key: "email", label: "Email" },
    {
      key: "estudiantes",
      label: "Hijos Vinculados",
      render: (value: unknown, item: Padre) => {
        const count =
          item.estudiantes_count ?? item.estudiantes?.length ?? 0;
        return (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {count} {count === 1 ? "hijo" : "hijos"}
            </span>
            {permissions.canEdit && (
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  handleGestionarEstudiantes(item);
                }}
              >
                Gestionar
              </Button>
            )}
          </div>
        );
      },
    },
    {
      key: "estado_cuenta",
      label: "Cuenta",
      render: (_value: unknown, item: Padre) => {
        const estaActivo = item.user?.is_active !== false;

        return (
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              estaActivo
                ? "bg-green-100 text-green-800"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {estaActivo ? "Activo" : "Inactivo"}
          </span>
        );
      },
    },
  ];

  const hasSearch = searchTerm.trim() !== "";
  const effectiveTotal = hasSearch
    ? padresFiltrados.length
    : pagination.totalItems || padres.length;
  const effectiveLastPage = hasSearch ? 1 : pagination.totalPages;
  const effectiveCurrentPage = hasSearch ? 1 : pagination.currentPage;

  return (
    <PermissionGuard
      requiredPermissions={["padres.view"]}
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Padres de Familia
            </h1>
            <p className="text-gray-600 mt-2">Gestión de padres de familia</p>
          </div>
          {permissions.canCreate && (
            <Button variant="primary" onClick={handleCreate}>
              + Agregar Padre
            </Button>
          )}
        </div>

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        {/* Filtro de búsqueda */}
        <Card>
          <div className="mb-4">
            <Input
              placeholder="Buscar por nombre, email, teléfono o DNI..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="text-sm text-gray-600">
            Mostrando {padresFiltrados.length} de {padres.length} padres
          </div>
        </Card>

        <Card>
          <Table
            columns={columns}
            data={padresFiltrados}
            loading={loading}
            onView={handleView}
            onEdit={permissions.canEdit ? handleEdit : undefined}
            extraActions={
              permissions.canEdit
                ? (item: Padre) =>
                    item.user_id ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleActivo(item)}
                        >
                          {item.user?.is_active === false
                            ? "Activar"
                            : "Desactivar"}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleRestablecerPassword(item)}
                          disabled={restableciendoCargando}
                        >
                          Contraseña
                        </Button>
                      </>
                    ) : (
                      <Link
                        href="/dashboard/usuarios"
                        className="text-xs font-medium text-[#04ADBF] hover:underline"
                      >
                        Sin cuenta · asignar
                      </Link>
                    )
                : undefined
            }
          />
        </Card>

        {effectiveTotal > 0 && (
          <Pagination
            currentPage={effectiveCurrentPage}
            lastPage={effectiveLastPage}
            total={effectiveTotal}
            perPage={pagination.perPage}
            onPageChange={(page) => {
              pagination.goToPage(page);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onPerPageChange={(newPerPage) => {
              pagination.updatePagination({ perPage: newPerPage });
            }}
          />
        )}

        <Modal
          isOpen={isOpen}
          onClose={close}
          title={editingItem ? "Editar Padre" : "Nuevo Padre"}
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Nombres"
                value={formData.nombres}
                onChange={(e) =>
                  setFormData({ ...formData, nombres: e.target.value })
                }
                required
                placeholder="Juan"
              />
              <Input
                label="Apellido Paterno"
                value={formData.apellido_paterno}
                onChange={(e) =>
                  setFormData({ ...formData, apellido_paterno: e.target.value })
                }
                required
                placeholder="García"
              />
              <Input
                label="Apellido Materno"
                value={formData.apellido_materno}
                onChange={(e) =>
                  setFormData({ ...formData, apellido_materno: e.target.value })
                }
                required
                placeholder="López"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="DNI (8 dígitos)"
                value={formData.dni}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 8) {
                    setFormData({ ...formData, dni: value });
                  }
                }}
                placeholder="12345678"
                required
                maxLength={8}
                pattern="[0-9]{8}"
                disabled={!!editingItem}
                helperText={
                  editingItem
                    ? "El DNI identifica al apoderado y no se edita desde aquí."
                    : undefined
                }
              />
              <Input
                label="Teléfono (9 dígitos)"
                type="tel"
                value={formData.telefono}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 9) {
                    setFormData({ ...formData, telefono: value });
                  }
                }}
                placeholder="987654321"
                pattern="9[0-9]{8}"
              />
            </div>
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="padre@email.com"
              helperText={
                editingItem
                  ? "Cambiar el correo también actualiza el acceso del apoderado."
                  : undefined
              }
            />
            <Input
              label="Dirección"
              value={formData.direccion}
              onChange={(e) =>
                setFormData({ ...formData, direccion: e.target.value })
              }
              placeholder="Av. Principal 123"
            />
            <Input
              label="Ocupación"
              value={formData.ocupacion}
              onChange={(e) =>
                setFormData({ ...formData, ocupacion: e.target.value })
              }
              placeholder="Ingeniero, Doctor, etc."
            />
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={close}>
                Cancelar
              </Button>
              <Button variant="primary" type="submit">
                {editingItem ? "Actualizar" : "Guardar"}
              </Button>
            </div>{" "}
          </form>
        </Modal>

        {/* Modal Ver Detalles */}
        <Modal
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
          title="Detalles del Padre de Familia"
          size="lg"
        >
          {viewingItem && (
            <div className="space-y-6">
              {/* Información Personal */}
              <div className="border-b pb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Información Personal
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">ID</p>
                    <p className="font-medium">{viewingItem.id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">DNI</p>
                    <p className="font-medium">
                      {viewingItem.dni || "No registrado"}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">Nombre Completo</p>
                    <p className="font-medium">
                      {viewingItem.nombres} {viewingItem.apellido_paterno}{" "}
                      {viewingItem.apellido_materno}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Ocupación</p>
                    <p className="font-medium">
                      {viewingItem.ocupacion || "No especificada"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Información de Contacto */}
              <div className="border-b pb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Información de Contacto
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium">
                      {viewingItem.email || "No registrado"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Teléfono</p>
                    <p className="font-medium">
                      {viewingItem.telefono || "No registrado"}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">Dirección</p>
                    <p className="font-medium">
                      {viewingItem.direccion || "No registrada"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Información de Hijos */}
              {viewingItem.estudiantes && viewingItem.estudiantes.length > 0 && (
                <div className="border-b pb-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    Hijos
                  </h3>
                  <div className="space-y-2">
                    {viewingItem.estudiantes.map((hijo, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <p className="font-medium">
                          {hijo.nombres} {hijo.apellido_paterno}{" "}
                          {hijo.apellido_materno}
                        </p>
                        {hijo.seccion && (
                          <p className="text-sm text-gray-600">
                            {hijo.seccion.nombre} - {hijo.seccion.grado?.nombre}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  onClick={() => setIsViewModalOpen(false)}
                >
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal Gestionar Estudiantes */}
        <Modal
          isOpen={isEstudiantesModalOpen}
          onClose={() => setIsEstudiantesModalOpen(false)}
          title={`Gestionar Hijos - ${padreSeleccionado?.nombre_completo || ""}`}
          size="lg"
        >
          {padreSeleccionado && (
            <div className="space-y-6">
              {error && (
                <Alert
                  type="error"
                  message={error}
                  onClose={() => setError(null)}
                />
              )}

              {/* Estudiantes Actualmente Vinculados */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Hijos Vinculados ({padreSeleccionado.estudiantes?.length || 0}
                  )
                </h3>
                {loadingEstudiantes ? (
                  <div className="text-center py-6 text-sm text-gray-500">
                    Cargando hijos vinculados...
                  </div>
                ) : padreSeleccionado.estudiantes &&
                  padreSeleccionado.estudiantes.length > 0 ? (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {padreSeleccionado.estudiantes.map((estudiante) => (
                      <div
                        key={estudiante.id}
                        className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            {estudiante.nombre_completo ||
                              `${estudiante.nombres} ${estudiante.apellido_paterno} ${estudiante.apellido_materno}`}
                          </p>
                          {estudiante.seccion && (
                            <p className="text-sm text-gray-600">
                              {estudiante.seccion.nombre}
                              {estudiante.seccion.grado &&
                                ` - ${estudiante.seccion.grado.nombre}`}
                            </p>
                          )}
                          <p className="text-xs text-gray-500">
                            DNI: {estudiante.dni}
                          </p>
                          {estudiante.pivot?.parentesco ? (
                            <p className="text-xs font-medium text-[#04ADBF]">
                              Vínculo:{" "}
                              {ETIQUETA_PARENTESCO[
                                estudiante.pivot.parentesco
                              ] ?? estudiante.pivot.parentesco}
                            </p>
                          ) : (
                            <p className="text-xs font-medium text-amber-700">
                              Vínculo no registrado
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            handleDesasociarEstudiante(estudiante.id)
                          }
                        >
                          Desvincular
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm py-4 text-center bg-gray-50 rounded-lg">
                    No hay hijos vinculados
                  </p>
                )}
              </div>

              {/* Estudiantes Disponibles para Asociar */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Estudiantes Disponibles
                </h3>
                <p className="text-xs text-gray-500 mb-3">
                  Solo aparecen estudiantes activos que todavía no tienen un
                  apoderado registrado.
                </p>
                <Input
                  placeholder="Buscar por nombre, apellidos o DNI"
                  value={busquedaDisponibles}
                  onChange={(evento) =>
                    setBusquedaDisponibles(evento.target.value)
                  }
                />

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Parentesco o vínculo *
                    </label>
                    <select
                      value={parentescoAsociar}
                      onChange={(evento) =>
                        setParentescoAsociar(
                          evento.target.value as
                            | "padre"
                            | "madre"
                            | "apoderado"
                            | "tutor",
                        )
                      }
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#04ADBF]"
                    >
                      <option value="padre">Padre</option>
                      <option value="madre">Madre</option>
                      <option value="apoderado">Apoderado</option>
                      <option value="tutor">Tutor</option>
                    </select>
                  </div>

                  <label
                    className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                      confirmaVinculo
                        ? "border-green-300 bg-green-50 text-green-800"
                        : "border-amber-300 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={confirmaVinculo}
                      onChange={(evento) =>
                        setConfirmaVinculo(evento.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-gray-300"
                    />
                    <span>
                      Confirmo que el estudiante es hijo o representado legal
                      de este apoderado. El vínculo quedará registrado en
                      auditoría.
                    </span>
                  </label>
                </div>

                <div className="mt-3">
                  {loadingEstudiantes ? (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <p className="mt-2 text-gray-600">
                        Cargando estudiantes...
                      </p>
                    </div>
                  ) : estudiantesDisponiblesFiltrados.length > 0 ? (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {estudiantesDisponiblesFiltrados.map((estudiante) => (
                        <div
                          key={estudiante.id}
                          className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {estudiante.nombre_completo ||
                                `${estudiante.nombres} ${estudiante.apellido_paterno} ${estudiante.apellido_materno}`}
                            </p>
                            {estudiante.seccion && (
                              <p className="text-sm text-gray-600">
                                {estudiante.seccion.nombre}
                                {estudiante.seccion.grado &&
                                  ` - ${estudiante.seccion.grado.nombre}`}
                              </p>
                            )}
                            <p className="text-xs text-gray-500">
                              DNI: {estudiante.dni}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={!confirmaVinculo}
                            onClick={() =>
                              handleAsociarEstudiante(estudiante.id)
                            }
                          >
                            Asociar
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm py-4 text-center bg-gray-50 rounded-lg">
                      {busquedaDisponibles.trim()
                        ? "Ningún estudiante coincide con la búsqueda."
                        : "No hay estudiantes disponibles para asociar."}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  variant="secondary"
                  onClick={() => setIsEstudiantesModalOpen(false)}
                >
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </Modal>

        <CredencialTemporalModal
          isOpen={credencialPassword !== null}
          usuario={credencialPassword?.usuario ?? null}
          passwordTemporal={credencialPassword?.password_temporal ?? ""}
          onClose={cerrarCredencial}
          error={errorRestablecer}
        />
      </div>
    </PermissionGuard>
  );
}
