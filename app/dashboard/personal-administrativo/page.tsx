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
  personalAdministrativoService,
  type DatosPersonalAdministrativo,
  type ResumenPersonalAdministrativo,
} from "@/src/lib/services";
import { descargarBlob } from "@/src/lib/utils";
import { PersonalAdministrativo } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";

type FormularioPersonal = DatosPersonalAdministrativo & {
  crear_usuario: boolean;
  password: string;
};

const formularioVacio = (): FormularioPersonal => ({
  nombres: "",
  apellido_paterno: "",
  apellido_materno: "",
  dni: "",
  email: "",
  telefono: "",
  cargo: "",
  area: "",
  fecha_ingreso: "",
  estado: "activo",
  crear_usuario: false,
  password: "",
});

const claseEstado = (estado: PersonalAdministrativo["estado"]) =>
  estado === "activo"
    ? "bg-green-100 text-green-800"
    : "bg-gray-100 text-gray-700";

export default function PersonalAdministrativoPage() {
  const permissions = usePermissions("personal_administrativo");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  const [personal, setPersonal] = useState<PersonalAdministrativo[]>([]);
  const [resumen, setResumen] = useState<ResumenPersonalAdministrativo>({
    total: 0,
    activos: 0,
    inactivos: 0,
    con_usuario: 0,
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

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<PersonalAdministrativo | null>(null);
  const [formulario, setFormulario] = useState<FormularioPersonal>(
    formularioVacio(),
  );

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
      const respuesta = await personalAdministrativoService.listar({
        page: pagina,
        per_page: porPagina,
        buscar: buscarAplicado || undefined,
        estado: filtroEstado || undefined,
      });

      setPersonal(respuesta.data ?? []);
      setTotal(respuesta.total ?? 0);
      setUltimaPagina(respuesta.last_page ?? 1);
      if (respuesta.resumen) {
        setResumen(respuesta.resumen);
      }

      if (pagina > (respuesta.last_page ?? 1)) {
        setPagina(respuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudo cargar el personal administrativo.");
    } finally {
      setLoading(false);
    }
  }, [pagina, porPagina, buscarAplicado, filtroEstado, handleError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const abrirCrear = () => {
    setEditando(null);
    setFormulario(formularioVacio());
    setError(null);
    setSuccess(null);
    setModalOpen(true);
  };

  const abrirEditar = (item: PersonalAdministrativo) => {
    setEditando(item);
    setFormulario({
      nombres: item.nombres,
      apellido_paterno: item.apellido_paterno,
      apellido_materno: item.apellido_materno ?? "",
      dni: item.dni,
      email: item.email ?? "",
      telefono: item.telefono ?? "",
      cargo: item.cargo,
      area: item.area ?? "",
      fecha_ingreso: item.fecha_ingreso?.slice(0, 10) ?? "",
      estado: item.estado,
      crear_usuario: false,
      password: "",
    });
    setError(null);
    setSuccess(null);
    setModalOpen(true);
  };

  const guardar = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formulario.nombres.trim() || !formulario.apellido_paterno.trim()) {
      setError("Indica los nombres y el apellido paterno.");
      return;
    }

    if (!/^\d{8}$/.test(formulario.dni.trim())) {
      setError("El DNI debe tener 8 dígitos.");
      return;
    }

    if (!formulario.cargo.trim()) {
      setError("Indica el cargo.");
      return;
    }

    const vaCrearUsuario =
      formulario.crear_usuario && !(editando?.user_id ?? null);

    if (vaCrearUsuario) {
      if (!formulario.email?.trim()) {
        setError("Indica el correo para crear la cuenta de acceso.");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.email.trim())) {
        setError("El correo electrónico no es válido.");
        return;
      }

      if (!formulario.password || formulario.password.length < 8) {
        setError("La contraseña debe tener al menos 8 caracteres.");
        return;
      }
    }

    if (formulario.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.email)) {
      setError("El correo electrónico no es válido.");
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      const datos: DatosPersonalAdministrativo = {
        nombres: formulario.nombres.trim(),
        apellido_paterno: formulario.apellido_paterno.trim(),
        apellido_materno: formulario.apellido_materno?.trim() || null,
        dni: formulario.dni.trim(),
        email: formulario.email?.trim() || null,
        telefono: formulario.telefono?.trim() || null,
        cargo: formulario.cargo.trim(),
        area: formulario.area?.trim() || null,
        fecha_ingreso: formulario.fecha_ingreso || null,
        estado: formulario.estado,
      };

      if (vaCrearUsuario) {
        datos.crear_usuario = true;
        datos.password = formulario.password;
      }

      const respuesta = editando
        ? await personalAdministrativoService.actualizar(editando.id, datos)
        : await personalAdministrativoService.crear(datos);

      handleSuccess(respuesta.message || "Registro guardado correctamente.");
      setModalOpen(false);
      setEditando(null);

      if (!editando && pagina !== 1) {
        setPagina(1);
        return;
      }

      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo guardar el registro.");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (item: PersonalAdministrativo) => {
    const nuevoEstado = item.estado === "activo" ? "inactivo" : "activo";
    const mensaje =
      nuevoEstado === "inactivo"
        ? `¿Desactivar a ${item.nombre_completo}? Su cuenta de acceso también se desactivará.`
        : `¿Activar a ${item.nombre_completo}?`;

    if (!confirm(mensaje)) {
      return;
    }

    try {
      const respuesta = await personalAdministrativoService.cambiarEstado(
        item.id,
        nuevoEstado,
      );
      handleSuccess(respuesta.message || "Estado actualizado.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado.");
    }
  };

  const eliminar = async (item: PersonalAdministrativo) => {
    if (
      !confirm(
        `¿Eliminar a ${item.nombre_completo} del personal administrativo? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await personalAdministrativoService.eliminar(item.id);
      handleSuccess(respuesta.message || "Registro eliminado.");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo eliminar el registro.");
    }
  };

  const descargarReporte = async (tipo: "excel" | "pdf") => {
    try {
      setDescargando(tipo);
      const blob =
        tipo === "excel"
          ? await personalAdministrativoService.exportarExcel()
          : await personalAdministrativoService.exportarPdf();

      descargarBlob(
        blob,
        tipo === "excel"
          ? "personal-administrativo.xlsx"
          : "personal-administrativo.pdf",
      );
      handleSuccess(`Reporte ${tipo.toUpperCase()} generado.`);
    } catch (err) {
      handleError(err, "No se pudo generar el reporte.");
    } finally {
      setDescargando(null);
    }
  };

  const columnas = [
    {
      key: "nombre_completo",
      label: "Persona",
      render: (_value: unknown, item: PersonalAdministrativo) => (
        <div className="max-w-xs">
          <p className="font-semibold text-gray-900 break-words">
            {item.nombre_completo}
          </p>
          <p className="mt-1 text-xs text-gray-500">DNI {item.dni}</p>
        </div>
      ),
    },
    {
      key: "cargo",
      label: "Cargo",
      render: (_value: unknown, item: PersonalAdministrativo) => (
        <div className="max-w-xs">
          <p className="text-gray-800">{item.cargo}</p>
          {item.area && (
            <p className="mt-1 text-xs text-gray-500">{item.area}</p>
          )}
        </div>
      ),
    },
    {
      key: "email",
      label: "Contacto",
      render: (_value: unknown, item: PersonalAdministrativo) => (
        <div className="max-w-xs text-sm">
          <p className="truncate text-gray-700">{item.email ?? "—"}</p>
          {item.telefono && (
            <p className="text-xs text-gray-500">{item.telefono}</p>
          )}
        </div>
      ),
    },
    {
      key: "fecha_ingreso",
      label: "Ingreso",
      render: (_value: unknown, item: PersonalAdministrativo) => (
        <span className="text-gray-700">
          {item.fecha_ingreso
            ? new Date(item.fecha_ingreso).toLocaleDateString("es-PE")
            : "—"}
        </span>
      ),
    },
    {
      key: "cuenta",
      label: "Cuenta",
      render: (_value: unknown, item: PersonalAdministrativo) =>
        item.user ? (
          <div>
            <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
              Con acceso
            </span>
            <p className="mt-1 text-xs text-gray-500">{item.user.email}</p>
          </div>
        ) : (
          <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
            Sin cuenta
          </span>
        ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, item: PersonalAdministrativo) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(item.estado)}`}
        >
          {item.estado === "activo" ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  const puedeCrearCuenta = !editando || !editando.user_id;

  return (
    <PermissionGuard
      requiredPermissions={["personal_administrativo.view"]}
      fallback={
        <div className="p-6">
          <Alert
            type="error"
            message="No tiene permisos para acceder al personal administrativo."
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Personal administrativo
            </h1>
            <p className="mt-2 text-gray-600">
              Registro del personal de apoyo administrativo y sus cuentas de
              acceso.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => descargarReporte("excel")}
              isLoading={descargando === "excel"}
              disabled={descargando !== null}
            >
              Excel
            </Button>
            <Button
              variant="outline"
              onClick={() => descargarReporte("pdf")}
              isLoading={descargando === "pdf"}
              disabled={descargando !== null}
            >
              PDF
            </Button>
            {permissions.canCreate && (
              <Button variant="primary" onClick={abrirCrear}>
                + Nuevo registro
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

        {error && !modalOpen && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Registrados
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.total}
            </p>
            <p className="mt-1 text-sm text-gray-500">En planilla</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Activos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.activos}
            </p>
            <p className="mt-1 text-sm text-gray-500">Disponibles</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Inactivos
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.inactivos}
            </p>
            <p className="mt-1 text-sm text-gray-500">Fuera de servicio</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Con acceso
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {resumen.con_usuario}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Cuentas de usuario activas o inactivas
            </p>
          </Card>
        </div>

        <Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
            <Input
              placeholder="Buscar por nombres, apellidos, DNI, cargo, área o correo..."
              value={buscar}
              onChange={(event) => setBuscar(event.target.value)}
              aria-label="Buscar personal administrativo"
            />
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={filtroEstado}
                onChange={(event) => {
                  setFiltroEstado(event.target.value);
                  setPagina(1);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                <option value="">Todos los estados</option>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                setBuscar("");
                setFiltroEstado("");
                setPagina(1);
              }}
            >
              Limpiar
            </Button>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            {total === 0
              ? "No hay registros que coincidan con los filtros."
              : `Mostrando ${personal.length} de ${total} registros.`}
          </div>
        </Card>

        <Card padding="none">
          <Table
            columns={columnas}
            data={personal}
            loading={loading}
            sortable={false}
            filtrable={false}
            extraActions={
              permissions.canEdit || permissions.canDelete
                ? (item: PersonalAdministrativo) => (
                    <div className="flex flex-wrap justify-end gap-2">
                      {permissions.canEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => abrirEditar(item)}
                        >
                          Editar
                        </Button>
                      )}
                      {permissions.canEdit && (
                        <Button
                          variant={
                            item.estado === "activo" ? "secondary" : "success"
                          }
                          size="sm"
                          onClick={() => cambiarEstado(item)}
                        >
                          {item.estado === "activo" ? "Desactivar" : "Activar"}
                        </Button>
                      )}
                      {permissions.canDelete && !item.user_id && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => eliminar(item)}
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
              onPerPageChange={(nuevo) => {
                setPorPagina(nuevo);
                setPagina(1);
              }}
            />
          )}
        </Card>

        <Modal
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditando(null);
            setError(null);
          }}
          title={
            editando
              ? "Editar personal administrativo"
              : "Nuevo personal administrativo"
          }
          size="xl"
        >
          <form onSubmit={guardar} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Nombres"
                value={formulario.nombres}
                onChange={(event) =>
                  setFormulario({ ...formulario, nombres: event.target.value })
                }
                placeholder="Nombres completos"
                maxLength={100}
                required
              />
              <Input
                label="Apellido paterno"
                value={formulario.apellido_paterno}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    apellido_paterno: event.target.value,
                  })
                }
                placeholder="Apellido paterno"
                maxLength={100}
                required
              />
              <Input
                label="Apellido materno"
                value={formulario.apellido_materno ?? ""}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    apellido_materno: event.target.value,
                  })
                }
                placeholder="Opcional"
                maxLength={100}
              />
              <Input
                label="DNI"
                value={formulario.dni}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    dni: event.target.value.replace(/\D/g, "").slice(0, 8),
                  })
                }
                placeholder="8 dígitos"
                inputMode="numeric"
                maxLength={8}
                required
              />
              <Input
                label="Cargo"
                value={formulario.cargo}
                onChange={(event) =>
                  setFormulario({ ...formulario, cargo: event.target.value })
                }
                placeholder="ej. Secretaria, Tesorería, Auxiliar"
                maxLength={100}
                required
              />
              <Input
                label="Área"
                value={formulario.area ?? ""}
                onChange={(event) =>
                  setFormulario({ ...formulario, area: event.target.value })
                }
                placeholder="ej. Administración, Dirección"
                maxLength={100}
              />
              <Input
                label="Email"
                type="email"
                value={formulario.email ?? ""}
                onChange={(event) =>
                  setFormulario({ ...formulario, email: event.target.value })
                }
                placeholder="correo@colegio.pe"
                maxLength={150}
              />
              <Input
                label="Teléfono"
                value={formulario.telefono ?? ""}
                onChange={(event) =>
                  setFormulario({ ...formulario, telefono: event.target.value })
                }
                placeholder="Opcional"
                maxLength={20}
              />
              <Input
                label="Fecha de ingreso"
                type="date"
                value={formulario.fecha_ingreso ?? ""}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    fecha_ingreso: event.target.value,
                  })
                }
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={formulario.estado}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    estado: event.target
                      .value as PersonalAdministrativo["estado"],
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50 sm:max-w-xs"
              >
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Si el registro está inactivo, su cuenta de acceso también queda
                desactivada.
              </p>
            </div>

            {puedeCrearCuenta && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={formulario.crear_usuario}
                    onChange={(event) =>
                      setFormulario({
                        ...formulario,
                        crear_usuario: event.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#04ADBF] focus:ring-[#04ADBF]"
                  />
                  <span>
                    <span className="block font-semibold text-gray-800">
                      Crear cuenta de acceso
                    </span>
                    <span className="block text-sm text-gray-600">
                      El usuario tendrá el rol Personal administrativo y podrá
                      iniciar sesión con el correo y la contraseña indicados.
                    </span>
                  </span>
                </label>

                {formulario.crear_usuario && (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Contraseña inicial"
                      type="password"
                      value={formulario.password}
                      onChange={(event) =>
                        setFormulario({
                          ...formulario,
                          password: event.target.value,
                        })
                      }
                      placeholder="Mínimo 8 caracteres"
                      minLength={8}
                      required
                    />
                    <div className="flex items-end">
                      <p className="text-xs text-gray-500">
                        Comparte la contraseña con la persona y pídele que la
                        cambie al ingresar.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {editando?.user && (
              <Alert
                type="info"
                message={`Este registro tiene la cuenta de acceso ${editando.user.email}. Los cambios de nombre, correo o estado se sincronizan con esa cuenta.`}
              />
            )}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary" isLoading={guardando}>
                {editando ? "Guardar cambios" : "Registrar"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
