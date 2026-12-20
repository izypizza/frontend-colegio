import {
  API_BASE_URL,
  API_TIMEOUT,
  HTTP_STATUS,
  REFRESH_TOKEN_KEY,
  TOKEN_KEY,
  USER_KEY,
} from "@/src/config/constants";

interface ApiError extends Error {
  response?: {
    status: number;
    data: unknown;
  };
  isForbidden?: boolean;
}

/**
 * Ventana muy corta para reutilizar una lectura idéntica. Sirve para absorber
 * montajes dobles y llamadas simultáneas de varios componentes, sin que un
 * formulario muestre datos viejos. Cualquier escritura limpia toda la caché.
 */
const VIGENCIA_LECTURA_MS = 3000;

class ApiClient {
  private baseURL: string;
  private timeout: number;
  private cacheLecturas = new Map<string, { expira: number; datos: unknown }>();
  private solicitudesEnVuelo = new Map<string, Promise<unknown>>();
  private revisionLecturas = 0;

  constructor(baseURL: string = API_BASE_URL, timeout: number = API_TIMEOUT) {
    this.baseURL = baseURL;
    this.timeout = timeout;
  }

  /**
   * Evita que dos componentes pidan lo mismo al mismo tiempo y que una lectura
   * idéntica se repita en ráfaga (montajes dobles, sidebar + página, etc.).
   */
  private limpiarLecturas(): void {
    this.revisionLecturas += 1;
    this.cacheLecturas.clear();
    this.solicitudesEnVuelo.clear();
  }

  private getHeaders(
    includeAuth: boolean = true,
    isFormData: boolean = false,
  ): HeadersInit {
    const headers: HeadersInit = {
      Accept: "application/json",
    };

    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    if (includeAuth) {
      const token = this.getToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  private async handleResponse<T>(
    response: Response,
    responseType: "json" | "blob" = "json",
  ): Promise<T> {
    const data =
      responseType === "blob" && response.ok
        ? null
        : await response.json().catch(() => null);

    if (!response.ok) {
      // Verificar si el sistema está en modo mantenimiento (503)
      if (response.status === 503 && data?.maintenance_mode) {
        if (typeof window !== "undefined") {
          // No redirigir si ya estamos en login o maintenance
          const currentPath = window.location.pathname;
          if (currentPath !== "/login" && currentPath !== "/maintenance") {
            window.location.href = "/maintenance";
          }
        }
        throw new Error(data?.message || "Sistema en mantenimiento");
      }

      if (response.status >= 500) {
        throw new Error(
          "No se pudo completar la solicitud. Inténtalo nuevamente más tarde.",
        );
      }

      if (response.status === HTTP_STATUS.UNAUTHORIZED) {
        this.clearAuth();
        if (typeof window !== "undefined") {
          sessionStorage.setItem("sesion_invalidada", "1");
          window.location.href = "/login";
        }
        throw new Error("Sesión expirada. Por favor inicia sesión nuevamente.");
      }

      // Verificar si es un error de permisos (403)
      if (response.status === HTTP_STATUS.FORBIDDEN) {
        const errorMessage =
          data?.message || "No tiene permisos para acceder a este recurso";

        // No hacer console.error aquí, será manejado por el componente
        const error = new Error(errorMessage) as ApiError;
        error.response = {
          status: response.status,
          data: {
            ...data,
            requiredRoles: data?.required_roles,
            userRole: data?.user_role,
          },
        };
        error.isForbidden = true;
        throw error;
      }

      // Crear un error con toda la información de respuesta
      const error = new Error(data?.message || "Error en la solicitud") as ApiError;
      error.response = {
        status: response.status,
        data: data,
      };
      throw error;
    }

    if (responseType === "blob") {
      return (await response.blob()) as T;
    }

    return data as T;
  }

  async request<T>(
    endpoint: string,
    options: RequestInit & {
      timeout?: number;
      responseType?: "json" | "blob";
    } = {},
  ): Promise<T> {
    const {
      timeout = this.timeout,
      responseType = "json",
      ...fetchOptions
    } = options;
    const url = `${this.baseURL}${endpoint}`;
    const metodo = (fetchOptions.method || "GET").toUpperCase();
    const esLectura = metodo === "GET" || metodo === "HEAD";
    const cacheable = esLectura && responseType === "json";

    if (!esLectura) {
      this.limpiarLecturas();
    } else if (cacheable) {
      const guardado = this.cacheLecturas.get(url);
      if (guardado && guardado.expira > Date.now()) {
        return guardado.datos as T;
      }

      const pendiente = this.solicitudesEnVuelo.get(url);
      if (pendiente) {
        return (await pendiente) as T;
      }
    }

    const ejecutar = (async (): Promise<T> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const isFormData =
          typeof FormData !== "undefined" &&
          fetchOptions.body instanceof FormData;
        const response = await fetch(url, {
          ...fetchOptions,
          credentials: "include",
          headers: this.getHeaders(true, isFormData),
          signal: controller.signal,
        });

        return await this.handleResponse<T>(response, responseType);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          throw new Error("La solicitud ha excedido el tiempo de espera");
        }
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    })();

    if (!cacheable) {
      return ejecutar;
    }

    const revision = this.revisionLecturas;
    this.solicitudesEnVuelo.set(url, ejecutar);

    try {
      const resultado = await ejecutar;
      if (revision === this.revisionLecturas) {
        this.cacheLecturas.set(url, {
          expira: Date.now() + VIGENCIA_LECTURA_MS,
          datos: resultado,
        });
      }
      return resultado;
    } finally {
      if (this.solicitudesEnVuelo.get(url) === ejecutar) {
        this.solicitudesEnVuelo.delete(url);
      }
    }
  }

  async get<T>(
    endpoint: string,
    options?: { params?: Record<string, unknown>; responseType?: "json" | "blob" },
  ): Promise<T> {
    let url = endpoint;
    if (options?.params) {
      const params = new URLSearchParams();
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
      const queryString = params.toString();
      if (queryString) {
        url = `${endpoint}?${queryString}`;
      }
    }
    return this.request<T>(url, {
      method: "GET",
      responseType: options?.responseType,
    });
  }

  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;
    return this.request<T>(endpoint, {
      method: "POST",
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;
    return this.request<T>(endpoint, {
      method: "PUT",
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE" });
  }

  setToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, token);
    }
    this.limpiarLecturas();
  }

  setRefreshToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(REFRESH_TOKEN_KEY, token);
    }
  }

  clearAuth(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this.limpiarLecturas();
  }
}

export const apiClient = new ApiClient();
