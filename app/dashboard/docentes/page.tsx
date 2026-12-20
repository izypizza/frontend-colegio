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
import { docenteService, userManagementService } from "@/src/lib/services";
import { Docente } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { useModalState } from "@/src/hooks/useModalState";
import { usePagination } from "@/src/hooks/usePagination";
import { useFilteredData } from "@/src/hooks/useFilteredData";
import { useRestablecerPassword } from "@/src/hooks/useRestablecerPassword";
import { useAuth } from "@/src/features/auth";
import Link from "next/link";
import { PermissionGuard } from "@/src/components/auth";
import { usePermissions } from "@/src/hooks/usePermissions";

export default function DocentesPage() {
  const ESPECIALIDADES = [
    "Matemáticas",
    "Comunicación",
    "Ciencias Sociales",
    "Ciencia y Tecnología",
    "Educación Física",
    "Arte y Cultura",
    "Inglés",
    "Educación Religiosa",
    "Tutoría",
    "Educación para el Trabajo",
    "Desarrollo Personal, Ciudadanía y Cívica",
  ];

  const [docentes, setDocentes] = useState<Docente[]>([]);
  const [loading, setLoading] = useState(true);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<Docente | null>(null);
  const [formData, setFormData] = useState({
    nombres: "",
    apellido_paterno: "",
    apellido_materno: "",
    especialidad: "",
    dni: "",
    email: "",
    telefono: "",
    direccion: "",
  });
  const [filterEspecialidad, setFilterEspecialidad] = useState("");

  const { user } = useAuth();
  const permissions = usePermissions("docentes");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();
  const {
    credencial: credencialPassword,
    cargando: restableciendoCargando,
    error: errorRestablecer,
    restablecer: restablecerPassword,
    cerrar: cerrarCredencial,
  } = useRestablecerPassword();
  const { isOpen, editingItem, openCreate, openEdit, close } =
    useModalState<Docente>();
  const pagination = usePagination();
  const { currentPage, perPage, updatePagination } = pagination;

  const {
    filteredData: docentesFiltrados,
    searchTerm,
    setSearchTerm,
  } = useFilteredData(docentes, (docente, term) => {
    const nombreCompleto =
      `${docente.nombres} ${docente.apellido_paterno} ${docente.apellido_materno}`.toLowerCase();
    const dni = docente.dni?.toLowerCase() || "";
    const email = docente.email?.toLowerCase() || "";
    return (
      nombreCompleto.includes(term.toLowerCase()) ||
      dni.includes(term.toLowerCase()) ||
      email.includes(term.toLowerCase())
    );
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await docenteService.getAll({
        page: currentPage,
        per_page: perPage,
      });

      if (
        data &&
        typeof data === "object" &&
        "data" in data &&
        "current_page" in data
      ) {
        setDocentes(data.data);
        updatePagination({
          currentPage: data.current_page,
          lastPage: data.last_page || 1,
          total: data.total || 0,
          perPage: data.per_page,
        });
      } else {
        const docentesArray = Array.isArray(data) ? data : [];
        setDocentes(docentesArray);
        updatePagination({
          currentPage: 1,
          lastPage: 1,
          total: docentesArray.length,
          perPage: docentesArray.length || perPage,
        });
      }
    } catch (err) {
      handleError(err, "Error al cargar los docentes");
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
      especialidad: "",
      dni: "",
      email: "",
      telefono: "",
      direccion: "",
    });
    openCreate();
  };

  const handleView = (item: Docente) => {
    setViewingItem(item);
    setIsViewModalOpen(true);
  };

  const handleEdit = (item: Docente) => {
    setFormData({
      nombres: item.nombres,
      apellido_paterno: item.apellido_paterno,
      apellido_materno: item.apellido_materno,
      especialidad: item.especialidad || "",
      dni: item.dni || "",
      email: item.email || "",
      telefono: item.telefono || "",
      direccion: item.direccion || "",
    });
    openEdit(item);
  };

  const handleToggleActivo = async (item: Docente) => {
    if (!item.user_id) {
      setError(
        "Este docente no tiene cuenta de acceso al sistema, no se puede activar ni desactivar.",
      );
      return;
    }

    const estaActivo = item.user?.is_active !== false;
    const accion = estaActivo ? "desactivar" : "activar";

    if (
      !confirm(
        `¿${estaActivo ? "Desactivar" : "Activar"} la cuenta de ${item.nombre_completo || item.nombres}? ` +
          (estaActivo
            ? "No podrá iniciar sesión, pero se conserva todo su historial."
            : "Podrá volver a iniciar sesión."),
      )
    ) {
      return;
    }

    try {
      await userManagementService.toggleActive(item.user_id);
      handleSuccess(
        `Cuenta ${estaActivo ? "desactivada" : "activada"} correctamente (${accion} realizada).`,
      );
      fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado de la cuenta");
    }
  };

  const handleRestablecerPassword = async (item: Docente) => {
    if (!item.user_id) {
      setError(
        "Este docente no tiene cuenta de acceso al sistema, no se puede restablecer la contraseña.",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const data = {
        ...formData,
        nombres: formData.nombres.trim(),
        apellido_paterno: formData.apellido_paterno.trim(),
        apellido_materno: formData.apellido_materno.trim(),
        dni: editingItem ? undefined : formData.dni.trim(),
        email: formData.email.trim().toLowerCase(),
        telefono: formData.telefono.trim(),
      };

      if (editingItem) {
        const response = await docenteService.update(editingItem.id, data);
        handleSuccess(response.message || "Docente actualizado correctamente");
      } else {
        const response = await docenteService.create(data);
        handleSuccess(response.message || "Docente creado correctamente");
      }

      close();
      fetchData();
    } catch (err) {
      handleError(err, "Error al guardar el docente");
    }
  };

  const docentesFiltradosCompletos = docentesFiltrados.filter((docente) => {
    const matchesEspecialidad =
      !filterEspecialidad || docente.especialidad === filterEspecialidad;
    return matchesEspecialidad;
  });

  const columns = [
    { key: "id", label: "ID" },
    {
      key: "nombre_completo",
      label: "Nombre Completo",
      render: (value: unknown, item: Docente) =>
        item.nombre_completo ||
        `${item.apellido_paterno} ${item.apellido_materno}, ${item.nombres}`,
    },
    { key: "especialidad", label: "Especialidad" },
    {
      key: "estado_cuenta",
      label: "Cuenta",
      render: (_value: unknown, item: Docente) => {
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

  return (
    <PermissionGuard
      requiredPermissions={["docentes.view"]}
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
            <h1 className="text-2xl font-bold text-gray-800">Docentes</h1>
            <p className="text-gray-600 mt-2">
              Gestión de docentes del colegio
            </p>
          </div>
          {permissions.canCreate && (
            <Button variant="primary" onClick={handleCreate}>
              + Nuevo Docente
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

        {/* Filtros de búsqueda */}
        <Card>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <Input
              placeholder="Buscar por nombre o email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
            <select
              value={filterEspecialidad}
              onChange={(e) => setFilterEspecialidad(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todas las especialidades</option>
              {ESPECIALIDADES.map((esp) => (
                <option key={esp} value={esp}>
                  {esp}
                </option>
              ))}
            </select>
          </div>
          <div className="text-sm text-gray-600">
            Mostrando {docentesFiltradosCompletos.length} de {docentes.length}{" "}
            docentes
          </div>
        </Card>

        <Card>
          <Table
            columns={columns}
            data={docentesFiltradosCompletos}
            loading={loading}
            onView={handleView}
            onEdit={permissions.canEdit ? handleEdit : undefined}
            extraActions={
              permissions.canEdit
                ? (item: Docente) =>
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

        {(user?.role === "admin" || user?.role === "auxiliar") &&
          pagination.totalItems > 0 && (
            <Pagination
              currentPage={pagination.currentPage}
              lastPage={pagination.totalPages}
              total={pagination.totalItems}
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
          title={editingItem ? "Editar Docente" : "Nuevo Docente"}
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
                placeholder="Roberto"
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
                label="DNI"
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
                    ? "El DNI identifica al docente y no se edita desde aquí."
                    : undefined
                }
              />
              <Input
                label="Teléfono (9 dígitos)"
                value={formData.telefono}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 9) {
                    setFormData({ ...formData, telefono: value });
                  }
                }}
                placeholder="987654321"
                maxLength={9}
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
              placeholder="docente@colegio.pe"
              required
              helperText={
                editingItem
                  ? "Cambiar el correo también actualiza el acceso del docente."
                  : undefined
              }
            />
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Especialidad *
              </label>
              <select
                value={formData.especialidad}
                onChange={(e) =>
                  setFormData({ ...formData, especialidad: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Seleccionar especialidad</option>
                {ESPECIALIDADES.map((esp) => (
                  <option key={esp} value={esp}>
                    {esp}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Teléfono (9 dígitos)"
              value={formData.telefono}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");
                if (value.length <= 9) {
                  setFormData({ ...formData, telefono: value });
                }
              }}
              placeholder="987654321"
              maxLength={9}
              pattern="9[0-9]{8}"
            />
            <Input
              label="Dirección"
              value={formData.direccion}
              onChange={(e) =>
                setFormData({ ...formData, direccion: e.target.value })
              }
              placeholder="Av. Principal 123"
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={close}>
                Cancelar
              </Button>
              <Button variant="primary" type="submit">
                {editingItem ? "Actualizar" : "Guardar"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
          title="Detalle del Docente"
          size="md"
        >
          {viewingItem && (
            <div className="space-y-6">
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
                      {`${viewingItem.nombres} ${viewingItem.apellido_paterno} ${viewingItem.apellido_materno}`}
                    </p>
                  </div>
                </div>
              </div>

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

              <div className="border-b pb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Información Profesional
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Especialidad</p>
                    <p className="font-medium">
                      {viewingItem.especialidad || "No especificada"}
                    </p>
                  </div>
                </div>
              </div>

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
