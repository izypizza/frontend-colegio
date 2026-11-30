export type PermissionAction = "view" | "create" | "update" | "delete";

interface PermissionError {
  response?: {
    status?: number;
    data?: {
      message?: string;
      requiredRoles?: string[];
      userRole?: string;
    };
  };
  isForbidden?: boolean;
  message?: string;
}

export function tienePermiso(
  permisos: Record<string, string[]> | undefined,
  module: string,
  action: PermissionAction = "view",
): boolean {
  return permisos?.[module]?.includes(action) ?? false;
}

export function isForbiddenError(error: unknown): boolean {
  const err = error as PermissionError | null | undefined;
  return err?.response?.status === 403 || err?.isForbidden === true;
}

export function getPermissionErrorInfo(error: unknown) {
  const err = error as PermissionError | null | undefined;
  return {
    message: err?.message || "No tiene permisos para esta acción",
    requiredRoles: err?.response?.data?.requiredRoles || [],
    userRole: err?.response?.data?.userRole || "",
  };
}
