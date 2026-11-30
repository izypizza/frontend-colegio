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
  permisoService,
  roleService,
  type DatosPermiso,
  type DatosRole,
} from "@/src/lib/services";
import { Permiso, Role } from "@/src/types/models";
import { useCallback, useEffect, useMemo, useState } from "react";

const ACCIONES: Permiso["accion"][] = ["view", "create", "update", "delete"];

const ETIQUETA_ACCION: Record<Permiso["accion"], string> = {
  view: "Ver",
  create: "Crear",
  update: "Editar",
  delete: "Eliminar",
};

const ESTADOS: Array<{ value: Role["estado"]; label: string }> = [
  { value: "activo", label: "Activo" },
  { value: "inactivo", label: "Inactivo" },
];

const formularioRoleVacio = (): DatosRole => ({
  nombre: "",
  etiqueta: "",
  descripcion: "",
  estado: "activo",
});

const formularioPermisoVacio = (): DatosPermiso => ({
  modulo: "",
  accion: "view",
  etiqueta: "",
  descripcion: "",
});

const claseEstado = (estado: Role["estado"]) =>
  estado === "activo"
    ? "bg-green-100 text-green-800"
    : "bg-gray-100 text-gray-700";

export default function RolesPermisosPage() {
  const permissions = usePermissions("roles_permisos");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  const [tab, setTab] = useState<"roles" | "permisos">("roles");

  const [roles, setRoles] = useState<Role[]>([]);
  const [rolesPagina, setRolesPagina] = useState(1);
  const [rolesPorPagina, setRolesPorPagina] = useState(10);
  const [rolesTotal, setRolesTotal] = useState(0);
  const [rolesUltimaPagina, setRolesUltimaPagina] = useState(1);
  const [buscarRole, setBuscarRole] = useState("");
  const [buscarRoleAplicado, setBuscarRoleAplicado] = useState("");
  const [filtroEstadoRole, setFiltroEstadoRole] = useState("");
  const [cargandoRoles, setCargandoRoles] = useState(true);

  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [permisosTotal, setPermisosTotal] = useState(0);
  const [modulos, setModulos] = useState<string[]>([]);
  const [buscarPermiso, setBuscarPermiso] = useState("");
  const [buscarPermisoAplicado, setBuscarPermisoAplicado] = useState("");
  const [filtroModulo, setFiltroModulo] = useState("");
  const [cargandoPermisos, setCargandoPermisos] = useState(true);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleEditando, setRoleEditando] = useState<Role | null>(null);
  const [roleForm, setRoleForm] = useState<DatosRole>(formularioRoleVacio());
  const [guardandoRole, setGuardandoRole] = useState(false);

  const [permisoModalOpen, setPermisoModalOpen] = useState(false);
  const [permisoEditando, setPermisoEditando] = useState<Permiso | null>(null);
  const [permisoForm, setPermisoForm] = useState<DatosPermiso>(
    formularioPermisoVacio(),
  );
  const [guardandoPermiso, setGuardandoPermiso] = useState(false);

  const [matrizOpen, setMatrizOpen] = useState(false);
  const [roleMatriz, setRoleMatriz] = useState<Role | null>(null);
  const [catalogoMatriz, setCatalogoMatriz] = useState<Permiso[]>([]);
  const [asignados, setAsignados] = useState<Set<number>>(new Set());
  const [filtroMatriz, setFiltroMatriz] = useState("");
  const [cargandoMatriz, setCargandoMatriz] = useState(false);
  const [guardandoMatriz, setGuardandoMatriz] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscarRoleAplicado(buscarRole.trim());
      setRolesPagina(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [buscarRole]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscarPermisoAplicado(buscarPermiso.trim());
    }, 350);

    return () => clearTimeout(timeout);
  }, [buscarPermiso]);

  const fetchRoles = useCallback(async () => {
    try {
      setCargandoRoles(true);
      const respuesta = await roleService.listar({
        page: rolesPagina,
        per_page: rolesPorPagina,
        buscar: buscarRoleAplicado || undefined,
        estado: filtroEstadoRole || undefined,
      });

      setRoles(respuesta.data ?? []);
      setRolesTotal(respuesta.total ?? 0);
      setRolesUltimaPagina(respuesta.last_page ?? 1);

      if (rolesPagina > (respuesta.last_page ?? 1)) {
        setRolesPagina(respuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudieron cargar los roles.");
    } finally {
      setCargandoRoles(false);
    }
  }, [
    rolesPagina,
    rolesPorPagina,
    buscarRoleAplicado,
    filtroEstadoRole,
    handleError,
  ]);

  const fetchPermisos = useCallback(async () => {
    try {
      setCargandoPermisos(true);
      const respuesta = await permisoService.listar({
        per_page: 200,
        buscar: buscarPermisoAplicado || undefined,
        modulo: filtroModulo || undefined,
      });

      setPermisos(respuesta.data ?? []);
      setPermisosTotal(respuesta.total ?? 0);
      setModulos(respuesta.modulos ?? []);
    } catch (err) {
      handleError(err, "No se pudieron cargar los permisos.");
    } finally {
      setCargandoPermisos(false);
    }
  }, [buscarPermisoAplicado, filtroModulo, handleError]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    fetchPermisos();
  }, [fetchPermisos]);

  const abrirCrearRole = () => {
    setRoleEditando(null);
    setRoleForm(formularioRoleVacio());
    setError(null);
    setSuccess(null);
    setRoleModalOpen(true);
  };

  const abrirEditarRole = (role: Role) => {
    setRoleEditando(role);
    setRoleForm({
      nombre: role.nombre,
      etiqueta: role.etiqueta,
      descripcion: role.descripcion ?? "",
      estado: role.estado,
    });
    setError(null);
    setSuccess(null);
    setRoleModalOpen(true);
  };

  const nombreRoleBloqueado = Boolean(
    roleEditando &&
      (roleEditando.es_sistema || (roleEditando.users_count ?? 0) > 0),
  );

  const guardarRole = async (event: React.FormEvent) => {
    event.preventDefault();

    const nombre = roleForm.nombre.trim();
    if (!/^[a-z0-9_]+$/.test(nombre)) {
      setError(
        "El identificador del rol solo puede contener minúsculas, números y guiones bajos.",
      );
      return;
    }

    if (!roleForm.etiqueta.trim()) {
      setError("Indica el nombre visible del rol.");
      return;
    }

    try {
      setGuardandoRole(true);
      setError(null);

      const datos: DatosRole = {
        nombre,
        etiqueta: roleForm.etiqueta.trim(),
        descripcion: roleForm.descripcion?.trim() || null,
        estado: roleForm.estado ?? "activo",
      };

      const respuesta = roleEditando
        ? await roleService.actualizar(roleEditando.id, {
            ...datos,
            ...(nombreRoleBloqueado ? { nombre: undefined } : {}),
          })
        : await roleService.crear(datos);

      handleSuccess(respuesta.message || "Rol guardado correctamente.");
      setRoleModalOpen(false);
      setRoleEditando(null);

      if (!roleEditando && rolesPagina !== 1) {
        setRolesPagina(1);
        return;
      }

      await fetchRoles();
      await fetchPermisos();
    } catch (err) {
      handleError(err, "No se pudo guardar el rol.");
    } finally {
      setGuardandoRole(false);
    }
  };

  const eliminarRole = async (role: Role) => {
    if (
      !confirm(
        `¿Eliminar el rol "${role.etiqueta}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await roleService.eliminar(role.id);
      handleSuccess(respuesta.message || "Rol eliminado.");
      await fetchRoles();
      await fetchPermisos();
    } catch (err) {
      handleError(err, "No se pudo eliminar el rol.");
    }
  };

  const abrirMatriz = async (role: Role) => {
    setRoleMatriz(role);
    setMatrizOpen(true);
    setFiltroMatriz("");
    setCatalogoMatriz([]);
    setAsignados(new Set());
    setError(null);
    setSuccess(null);

    try {
      setCargandoMatriz(true);
      const respuesta = await roleService.obtenerPermisos(role.id);
      setCatalogoMatriz(respuesta.permisos ?? []);
      setAsignados(new Set(respuesta.asignados ?? []));
    } catch (err) {
      handleError(err, "No se pudieron cargar los permisos del rol.");
      setMatrizOpen(false);
    } finally {
      setCargandoMatriz(false);
    }
  };

  const alternarPermiso = (permisoId: number) => {
    if (roleMatriz?.nombre === "admin") {
      return;
    }

    setAsignados((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(permisoId)) {
        siguiente.delete(permisoId);
      } else {
        siguiente.add(permisoId);
      }
      return siguiente;
    });
  };

  const alternarModulo = (permisosDelModulo: Permiso[], marcar: boolean) => {
    if (roleMatriz?.nombre === "admin") {
      return;
    }

    setAsignados((actual) => {
      const siguiente = new Set(actual);
      permisosDelModulo.forEach((permiso) => {
        if (marcar) {
          siguiente.add(permiso.id);
        } else {
          siguiente.delete(permiso.id);
        }
      });
      return siguiente;
    });
  };

  const guardarMatriz = async () => {
    if (!roleMatriz) {
      return;
    }

    try {
      setGuardandoMatriz(true);
      setError(null);
      const respuesta = await roleService.actualizarPermisos(
        roleMatriz.id,
        Array.from(asignados),
      );

      handleSuccess(
        respuesta.message || "Permisos del rol actualizados correctamente.",
      );
      setMatrizOpen(false);
      setRoleMatriz(null);
      await fetchRoles();
    } catch (err) {
      handleError(err, "No se pudieron actualizar los permisos del rol.");
    } finally {
      setGuardandoMatriz(false);
    }
  };

  const modulosMatriz = useMemo(() => {
    const termino = filtroMatriz.trim().toLowerCase();
    const agrupados = new Map<string, Permiso[]>();

    catalogoMatriz.forEach((permiso) => {
      if (
        termino &&
        !permiso.modulo.toLowerCase().includes(termino) &&
        !permiso.etiqueta.toLowerCase().includes(termino)
      ) {
        return;
      }

      const lista = agrupados.get(permiso.modulo) ?? [];
      lista.push(permiso);
      agrupados.set(permiso.modulo, lista);
    });

    return Array.from(agrupados.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([modulo, items]) => ({ modulo, permisos: items }));
  }, [catalogoMatriz, filtroMatriz]);

  const abrirCrearPermiso = () => {
    setPermisoEditando(null);
    setPermisoForm(formularioPermisoVacio());
    setError(null);
    setSuccess(null);
    setPermisoModalOpen(true);
  };

  const abrirEditarPermiso = (permiso: Permiso) => {
    setPermisoEditando(permiso);
    setPermisoForm({
      modulo: permiso.modulo,
      accion: permiso.accion,
      etiqueta: permiso.etiqueta,
      descripcion: permiso.descripcion ?? "",
    });
    setError(null);
    setSuccess(null);
    setPermisoModalOpen(true);
  };

  const guardarPermiso = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!/^[a-z0-9_]+$/.test(permisoForm.modulo.trim())) {
      setError(
        "El módulo solo puede contener minúsculas, números y guiones bajos.",
      );
      return;
    }

    if (!permisoForm.etiqueta.trim()) {
      setError("Indica el nombre visible del permiso.");
      return;
    }

    try {
      setGuardandoPermiso(true);
      setError(null);

      const datos: DatosPermiso = {
        modulo: permisoForm.modulo.trim(),
        accion: permisoForm.accion,
        etiqueta: permisoForm.etiqueta.trim(),
        descripcion: permisoForm.descripcion?.trim() || null,
      };

      const respuesta = permisoEditando
        ? await permisoService.actualizar(permisoEditando.id, datos)
        : await permisoService.crear(datos);

      handleSuccess(respuesta.message || "Permiso guardado correctamente.");
      setPermisoModalOpen(false);
      setPermisoEditando(null);
      await fetchPermisos();
      await fetchRoles();
    } catch (err) {
      handleError(err, "No se pudo guardar el permiso.");
    } finally {
      setGuardandoPermiso(false);
    }
  };

  const eliminarPermiso = async (permiso: Permiso) => {
    if (
      !confirm(
        `¿Eliminar el permiso "${permiso.modulo}.${permiso.accion}"? Se quitará de todos los roles.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await permisoService.eliminar(permiso.id);
      handleSuccess(respuesta.message || "Permiso eliminado.");
      await fetchPermisos();
      await fetchRoles();
    } catch (err) {
      handleError(err, "No se pudo eliminar el permiso.");
    }
  };

  const columnasRoles = [
    {
      key: "etiqueta",
      label: "Rol",
      render: (_value: unknown, role: Role) => (
        <div className="max-w-xs">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-gray-900 break-words">
              {role.etiqueta}
            </p>
            {role.es_sistema && (
              <span className="rounded-full bg-[#04ADBF]/10 px-2 py-0.5 text-xs font-semibold text-[#04ADBF]">
                Sistema
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">{role.nombre}</p>
          {role.descripcion && (
            <p className="mt-1 text-sm text-gray-600 break-words">
              {role.descripcion}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "users_count",
      label: "Usuarios",
      render: (_value: unknown, role: Role) => (
        <span className="text-gray-700">{role.users_count ?? 0}</span>
      ),
    },
    {
      key: "permisos_count",
      label: "Permisos",
      render: (_value: unknown, role: Role) => (
        <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
          {role.permisos_count ?? 0}
        </span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, role: Role) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(role.estado)}`}
        >
          {role.estado === "activo" ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  const columnasPermisos = [
    {
      key: "modulo",
      label: "Módulo",
      render: (_value: unknown, permiso: Permiso) => (
        <div>
          <p className="font-semibold text-gray-900">{permiso.modulo}</p>
          {permiso.descripcion && (
            <p className="mt-1 max-w-xs text-xs text-gray-500 break-words">
              {permiso.descripcion}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "accion",
      label: "Acción",
      render: (_value: unknown, permiso: Permiso) => (
        <span className="inline-flex rounded-full bg-[#F2F0CE] px-3 py-1 text-xs font-semibold text-gray-800">
          {ETIQUETA_ACCION[permiso.accion]}
        </span>
      ),
    },
    {
      key: "etiqueta",
      label: "Nombre visible",
      render: (_value: unknown, permiso: Permiso) => (
        <span className="text-gray-700">{permiso.etiqueta}</span>
      ),
    },
    {
      key: "roles_count",
      label: "Roles",
      render: (_value: unknown, permiso: Permiso) => (
        <span className="text-gray-700">{permiso.roles_count ?? 0}</span>
      ),
    },
    {
      key: "es_sistema",
      label: "Origen",
      render: (_value: unknown, permiso: Permiso) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            permiso.es_sistema
              ? "bg-blue-100 text-blue-800"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          {permiso.es_sistema ? "Sistema" : "Personalizado"}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["roles_permisos.view"]}
      fallback={
        <div className="p-6">
          <Alert
            type="error"
            message="No tiene permisos para administrar roles y permisos."
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Roles y permisos
            </h1>
            <p className="mt-2 text-gray-600">
              Define qué puede ver y hacer cada rol. Los cambios se aplican a
              todos los usuarios de ese rol.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {tab === "roles" && permissions.canCreate && (
              <Button variant="primary" onClick={abrirCrearRole}>
                + Nuevo rol
              </Button>
            )}
            {tab === "permisos" && permissions.canCreate && (
              <Button variant="primary" onClick={abrirCrearPermiso}>
                + Nuevo permiso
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

        {error && !roleModalOpen && !permisoModalOpen && !matrizOpen && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}

        <div className="flex flex-wrap gap-2 border-b border-gray-200">
          <button
            type="button"
            onClick={() => setTab("roles")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              tab === "roles"
                ? "border-[#04ADBF] text-[#04ADBF]"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            Roles y accesos ({rolesTotal})
          </button>
          <button
            type="button"
            onClick={() => setTab("permisos")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              tab === "permisos"
                ? "border-[#04ADBF] text-[#04ADBF]"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            Catálogo de permisos ({permisosTotal})
          </button>
        </div>

        {tab === "roles" ? (
          <>
            <Card>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
                <Input
                  placeholder="Buscar por nombre o identificador del rol..."
                  value={buscarRole}
                  onChange={(event) => setBuscarRole(event.target.value)}
                  aria-label="Buscar rol"
                />
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Estado
                  </label>
                  <select
                    value={filtroEstadoRole}
                    onChange={(event) => {
                      setFiltroEstadoRole(event.target.value);
                      setRolesPagina(1);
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
                <Button
                  variant="ghost"
                  onClick={() => {
                    setBuscarRole("");
                    setFiltroEstadoRole("");
                    setRolesPagina(1);
                  }}
                >
                  Limpiar
                </Button>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                {rolesTotal === 0
                  ? "No hay roles que coincidan con los filtros."
                  : `Mostrando ${roles.length} de ${rolesTotal} roles.`}
              </div>
            </Card>

            <Card padding="none">
              <Table
                columns={columnasRoles}
                data={roles}
                loading={cargandoRoles}
                sortable={false}
                filtrable={false}
                extraActions={
                  permissions.canEdit || permissions.canDelete
                    ? (role: Role) => (
                        <div className="flex flex-wrap justify-end gap-2">
                          {permissions.canEdit && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => abrirMatriz(role)}
                            >
                              Permisos
                            </Button>
                          )}
                          {permissions.canEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => abrirEditarRole(role)}
                            >
                              Editar
                            </Button>
                          )}
                          {permissions.canDelete &&
                            !role.es_sistema &&
                            (role.users_count ?? 0) === 0 && (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => eliminarRole(role)}
                              >
                                Eliminar
                              </Button>
                            )}
                        </div>
                      )
                    : undefined
                }
              />
              {rolesTotal > 0 && (
                <Pagination
                  currentPage={rolesPagina}
                  lastPage={rolesUltimaPagina}
                  total={rolesTotal}
                  perPage={rolesPorPagina}
                  onPageChange={setRolesPagina}
                  onPerPageChange={(nuevo) => {
                    setRolesPorPagina(nuevo);
                    setRolesPagina(1);
                  }}
                />
              )}
            </Card>
          </>
        ) : (
          <>
            <Card>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_240px_auto] md:items-end">
                <Input
                  placeholder="Buscar por módulo, acción o nombre visible..."
                  value={buscarPermiso}
                  onChange={(event) => setBuscarPermiso(event.target.value)}
                  aria-label="Buscar permiso"
                />
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Módulo
                  </label>
                  <select
                    value={filtroModulo}
                    onChange={(event) => setFiltroModulo(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
                  >
                    <option value="">Todos los módulos</option>
                    {modulos.map((modulo) => (
                      <option key={modulo} value={modulo}>
                        {modulo}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setBuscarPermiso("");
                    setFiltroModulo("");
                  }}
                >
                  Limpiar
                </Button>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                {permisosTotal === 0
                  ? "No hay permisos que coincidan con los filtros."
                  : `Mostrando ${permisos.length} de ${permisosTotal} permisos.`}
              </div>
            </Card>

            <Card padding="none">
              <Table
                columns={columnasPermisos}
                data={permisos}
                loading={cargandoPermisos}
                sortable={false}
                filtrable={false}
                extraActions={
                  permissions.canEdit || permissions.canDelete
                    ? (permiso: Permiso) => (
                        <div className="flex flex-wrap justify-end gap-2">
                          {permissions.canEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => abrirEditarPermiso(permiso)}
                            >
                              Editar
                            </Button>
                          )}
                          {permissions.canDelete && !permiso.es_sistema && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => eliminarPermiso(permiso)}
                            >
                              Eliminar
                            </Button>
                          )}
                        </div>
                      )
                    : undefined
                }
              />
            </Card>
          </>
        )}

        <Modal
          isOpen={roleModalOpen}
          onClose={() => {
            setRoleModalOpen(false);
            setRoleEditando(null);
            setError(null);
          }}
          title={roleEditando ? "Editar rol" : "Nuevo rol"}
          size="lg"
        >
          <form onSubmit={guardarRole} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Identificador"
                value={roleForm.nombre}
                onChange={(event) =>
                  setRoleForm({
                    ...roleForm,
                    nombre: event.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9_]/g, ""),
                  })
                }
                placeholder="ej. coordinador_academico"
                maxLength={50}
                disabled={nombreRoleBloqueado}
                required
              />
              <Input
                label="Nombre visible"
                value={roleForm.etiqueta}
                onChange={(event) =>
                  setRoleForm({ ...roleForm, etiqueta: event.target.value })
                }
                placeholder="ej. Coordinador académico"
                maxLength={100}
                required
              />
            </div>

            {nombreRoleBloqueado && (
              <p className="text-sm text-gray-600">
                El identificador no se puede cambiar
                {roleEditando?.es_sistema
                  ? " porque es un rol del sistema."
                  : " porque el rol tiene usuarios asignados."}
              </p>
            )}

            <Input
              label="Descripción"
              value={roleForm.descripcion ?? ""}
              onChange={(event) =>
                setRoleForm({ ...roleForm, descripcion: event.target.value })
              }
              placeholder="Describe brevemente qué puede hacer este rol"
              maxLength={255}
            />

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={roleForm.estado}
                onChange={(event) =>
                  setRoleForm({
                    ...roleForm,
                    estado: event.target.value as Role["estado"],
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                {ESTADOS.map((estado) => (
                  <option key={estado.value} value={estado.value}>
                    {estado.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Si el rol queda inactivo, sus usuarios no podrán iniciar sesión
                hasta reactivarlo.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleModalOpen(false)}
                disabled={guardandoRole}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary" isLoading={guardandoRole}>
                {roleEditando ? "Guardar cambios" : "Crear rol"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={permisoModalOpen}
          onClose={() => {
            setPermisoModalOpen(false);
            setPermisoEditando(null);
            setError(null);
          }}
          title={permisoEditando ? "Editar permiso" : "Nuevo permiso"}
          size="lg"
        >
          <form onSubmit={guardarPermiso} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            {permisoEditando?.es_sistema && (
              <Alert
                type="info"
                message="Este permiso pertenece al sistema. Puedes cambiar su nombre visible y descripción, pero no el módulo ni la acción."
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Input
                  label="Módulo"
                  value={permisoForm.modulo}
                  onChange={(event) =>
                    setPermisoForm({
                      ...permisoForm,
                      modulo: event.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9_]/g, ""),
                    })
                  }
                  placeholder="ej. biblioteca"
                  maxLength={50}
                  list="modulos-permiso"
                  disabled={permisoEditando?.es_sistema}
                  required
                />
                <datalist id="modulos-permiso">
                  {modulos.map((modulo) => (
                    <option key={modulo} value={modulo} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Acción
                </label>
                <select
                  value={permisoForm.accion}
                  onChange={(event) =>
                    setPermisoForm({
                      ...permisoForm,
                      accion: event.target.value as Permiso["accion"],
                    })
                  }
                  disabled={permisoEditando?.es_sistema}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50 disabled:bg-gray-100"
                >
                  {ACCIONES.map((accion) => (
                    <option key={accion} value={accion}>
                      {ETIQUETA_ACCION[accion]} ({accion})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Input
              label="Nombre visible"
              value={permisoForm.etiqueta}
              onChange={(event) =>
                setPermisoForm({ ...permisoForm, etiqueta: event.target.value })
              }
              placeholder="ej. Gestionar libros"
              maxLength={100}
              required
            />

            <Input
              label="Descripción"
              value={permisoForm.descripcion ?? ""}
              onChange={(event) =>
                setPermisoForm({
                  ...permisoForm,
                  descripcion: event.target.value,
                })
              }
              placeholder="Opcional"
              maxLength={255}
            />

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPermisoModalOpen(false)}
                disabled={guardandoPermiso}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={guardandoPermiso}
              >
                {permisoEditando ? "Guardar cambios" : "Crear permiso"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={matrizOpen}
          onClose={() => {
            setMatrizOpen(false);
            setRoleMatriz(null);
            setError(null);
          }}
          title={
            roleMatriz
              ? `Permisos de ${roleMatriz.etiqueta}`
              : "Permisos del rol"
          }
          size="xl"
        >
          <div className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}

            {roleMatriz?.nombre === "admin" && (
              <Alert
                type="info"
                message="El rol administrador conserva todos los permisos del sistema para evitar que nadie quede sin acceso."
              />
            )}

            <Input
              placeholder="Filtrar módulos o permisos..."
              value={filtroMatriz}
              onChange={(event) => setFiltroMatriz(event.target.value)}
              aria-label="Filtrar permisos del rol"
            />

            {cargandoMatriz ? (
              <div className="flex min-h-[200px] items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#04ADBF]" />
              </div>
            ) : modulosMatriz.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-600">
                No hay permisos que coincidan con el filtro.
              </p>
            ) : (
              <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                {modulosMatriz.map(({ modulo, permisos: permisosDelModulo }) => {
                  const marcados = permisosDelModulo.filter((permiso) =>
                    asignados.has(permiso.id),
                  ).length;
                  const todosMarcados = marcados === permisosDelModulo.length;

                  return (
                    <div
                      key={modulo}
                      className="rounded-lg border border-gray-200 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-900">
                            {modulo}
                          </p>
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                            {marcados}/{permisosDelModulo.length}
                          </span>
                        </div>
                        {roleMatriz?.nombre !== "admin" && (
                          <button
                            type="button"
                            onClick={() =>
                              alternarModulo(permisosDelModulo, !todosMarcados)
                            }
                            className="text-xs font-semibold text-[#04ADBF] hover:underline"
                          >
                            {todosMarcados ? "Quitar todos" : "Marcar todos"}
                          </button>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {permisosDelModulo.map((permiso) => (
                          <label
                            key={permiso.id}
                            className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ${
                              asignados.has(permiso.id)
                                ? "border-[#04ADBF] bg-[#04ADBF]/5"
                                : "border-gray-200 bg-white"
                            } ${
                              roleMatriz?.nombre === "admin"
                                ? "cursor-not-allowed opacity-80"
                                : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={asignados.has(permiso.id)}
                              onChange={() => alternarPermiso(permiso.id)}
                              disabled={roleMatriz?.nombre === "admin"}
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#04ADBF] focus:ring-[#04ADBF]"
                            />
                            <span>
                              <span className="block font-semibold text-gray-800">
                                {ETIQUETA_ACCION[permiso.accion]}
                              </span>
                              <span className="block text-xs text-gray-500">
                                {permiso.etiqueta}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-600">
                {asignados.size} permiso{asignados.size === 1 ? "" : "s"}{" "}
                seleccionado{asignados.size === 1 ? "" : "s"}.
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMatrizOpen(false)}
                  disabled={guardandoMatriz}
                >
                  Cancelar
                </Button>
                {roleMatriz?.nombre !== "admin" && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={guardarMatriz}
                    isLoading={guardandoMatriz}
                    disabled={cargandoMatriz}
                  >
                    Guardar permisos
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
