"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import React from "react";
import { useAuth } from "@/src/features/auth/hooks/useAuth";
import { UserRole } from "@/src/types";
import { useModulosActivos } from "@/src/hooks/useModulosActivos";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: UserRole[]; // Roles que pueden ver este item
  modulo?:
    | "biblioteca"
    | "elecciones"
    | "permisos"
    | "calificaciones"
    | "asistencias"
    | "horarios"
    | "personal_administrativo";
}

const menuItems: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    roles: [
      UserRole.ADMIN,
      UserRole.AUXILIAR,
      UserRole.DOCENTE,
      UserRole.PADRE,
      UserRole.ESTUDIANTE,
      UserRole.BIBLIOTECARIO,
    ],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        />
      </svg>
    ),
  },
  {
    label: "Estudiantes",
    href: "/dashboard/estudiantes",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
  },
  {
    label: "Matrículas",
    href: "/dashboard/matriculas",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
    ),
  },
  {
    label: "Docentes",
    href: "/dashboard/docentes",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  {
    label: "Personal administrativo",
    href: "/dashboard/personal-administrativo",
    modulo: "personal_administrativo",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    label: "Carga académica",
    href: "/dashboard/planificacion/carga",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      </svg>
    ),
  },
  {
    label: "Padres",
    href: "/dashboard/padres",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 4 0 014 0z"
        />
      </svg>
    ),
  },
  {
    label: "Kardex estudiantil",
    href: "/dashboard/kardex",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
    ),
  },
  {
    label: "Grados",
    href: "/dashboard/grados",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
      </svg>
    ),
  },
  {
    label: "Materias",
    href: "/dashboard/materias",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
  },
  {
    label: "Niveles y turnos",
    href: "/dashboard/niveles-turnos",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 6h16M4 12h16M4 18h16M8 6v12M16 6v12"
        />
      </svg>
    ),
  },
  {
    label: "Periodos",
    href: "/dashboard/periodos",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    label: "Gestión educativa",
    href: "/dashboard/gestion-educativa",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    label: "Horarios",
    href: "/dashboard/planificacion/horario",
    roles: [
      UserRole.ADMIN,
      UserRole.AUXILIAR,
      UserRole.DOCENTE,
      UserRole.ESTUDIANTE,
    ],
    modulo: "horarios",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    label: "Competencias CNEB",
    href: "/dashboard/competencias",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
    ),
  },
  {
    label: "Evidencias de evaluación",
    href: "/dashboard/docente/actividades",
    roles: [UserRole.DOCENTE],
    modulo: "calificaciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 17v-6h13M9 7h13M4 7h.01M4 12h.01M4 17h.01"
        />
      </svg>
    ),
  },
  {
    label: "Calificar competencias",
    href: "/dashboard/docente/competencias",
    roles: [UserRole.DOCENTE],
    modulo: "calificaciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    label: "Libro de notas",
    href: "/dashboard/calificaciones/libro",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR, UserRole.DOCENTE],
    modulo: "calificaciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 10h18M3 6h18M3 14h18M3 18h18"
        />
      </svg>
    ),
  },
  {
    label: "Calificaciones",
    href: "/dashboard/calificaciones",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR, UserRole.DOCENTE],
    modulo: "calificaciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
        />
      </svg>
    ),
  },
  {
    label: "Asistencias",
    href: "/dashboard/asistencias",
    roles: [UserRole.ADMIN, UserRole.AUXILIAR],
    modulo: "asistencias",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    label: "Biblioteca",
    href: "/dashboard/biblioteca",
    roles: [UserRole.ADMIN, UserRole.BIBLIOTECARIO],
    modulo: "biblioteca",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
  },
  {
    label: "Préstamos",
    href: "/dashboard/prestamos",
    roles: [UserRole.ADMIN, UserRole.BIBLIOTECARIO],
    modulo: "biblioteca",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
        />
      </svg>
    ),
  },
  {
    label: "Reportes de Biblioteca",
    href: "/dashboard/biblioteca/estadisticas",
    roles: [UserRole.ADMIN, UserRole.BIBLIOTECARIO],
    modulo: "biblioteca",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
  {
    label: "Bibliotecario",
    href: "/dashboard/bibliotecarios",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422A12.083 12.083 0 0119.5 15.5 11.953 11.953 0 0112 19c-2.45 0-4.717-.74-6.61-2.007A12.083 12.083 0 014.34 15.58L12 14z"
        />
      </svg>
    ),
  },
  {
    label: "Auxiliar",
    href: "/dashboard/auxiliares",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M5 13l4 4L19 7M9 5a4 4 0 11-8 0 4 4 0 018 0zm0 14a7 7 0 01-7-7h7v7z"
        />
      </svg>
    ),
  },
  {
    label: "Instituciones",
    href: "/dashboard/instituciones",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
      </svg>
    ),
  },
  {
    label: "Elecciones",
    href: "/dashboard/elecciones",
    roles: [UserRole.ESTUDIANTE],
    modulo: "elecciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      </svg>
    ),
  },
  {
    label: "Gestión Elecciones",
    href: "/dashboard/elecciones-admin",
    roles: [UserRole.ADMIN],
    modulo: "elecciones",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
        />
      </svg>
    ),
  },
  {
    label: "Permisos Auxiliares",
    href: "/dashboard/permisos-auxiliares",
    roles: [UserRole.ADMIN],
    modulo: "permisos",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
        />
      </svg>
    ),
  },
  {
    label: "Gestión de Usuarios",
    href: "/dashboard/usuarios",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
  },
  {
    label: "Chat Docente-Padre",
    href: "/dashboard/chat",
    roles: [UserRole.DOCENTE, UserRole.PADRE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    ),
  },
  {
    label: "Monitoreo Chat",
    href: "/dashboard/chat-admin",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
      </svg>
    ),
  },
  {
    label: "Roles y permisos",
    href: "/dashboard/roles-permisos",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 11c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3zm0 0h8m-4 0v3m-4-6v3M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    label: "Auditoría",
    href: "/dashboard/auditoria",
    roles: [UserRole.ADMIN],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
    ),
  },
  {
    label: "Mis Permisos",
    href: "/dashboard/mis-permisos",
    roles: [UserRole.AUXILIAR],
    modulo: "permisos",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      </svg>
    ),
  },
  // Portal Estudiante - Biblioteca
  {
    label: "Biblioteca",
    href: "/dashboard/estudiante/biblioteca",
    roles: [UserRole.ESTUDIANTE],
    modulo: "biblioteca",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
  },
  // Items específicos para Docente
  {
    label: "Mis Clases",
    href: "/dashboard/docente/mis-clases",
    roles: [UserRole.DOCENTE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
  },
  {
    label: "Mis Estudiantes",
    href: "/dashboard/docente/mis-estudiantes",
    roles: [UserRole.DOCENTE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  {
    label: "Llamar Lista",
    href: "/dashboard/docente/llamar-lista",
    roles: [UserRole.DOCENTE],
    modulo: "asistencias",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      </svg>
    ),
  },
  // Items específicos para Estudiante
  {
    label: "Mis clases",
    href: "/dashboard/estudiante/mis-clases",
    roles: [UserRole.ESTUDIANTE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
  },
  {
    label: "Mis Calificaciones",
    href: "/dashboard/estudiante/mis-calificaciones",
    roles: [UserRole.ESTUDIANTE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
        />
      </svg>
    ),
  },
  {
    label: "Mis Asistencias",
    href: "/dashboard/estudiante/mis-asistencias",
    roles: [UserRole.ESTUDIANTE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  // Items específicos para Padre
  {
    label: "Mis Hijos",
    href: "/dashboard/padre/mis-hijos",
    roles: [UserRole.PADRE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  {
    label: "Horario de mis hijos",
    href: "/dashboard/padre/horarios",
    roles: [UserRole.PADRE],
    modulo: "horarios",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    label: "Calificaciones de Hijos",
    href: "/dashboard/padre/calificaciones",
    roles: [UserRole.PADRE],
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
        />
      </svg>
    ),
  },
];

const MODULO_POR_RUTA: Record<string, string> = {
  "/dashboard/estudiantes": "estudiantes",
  "/dashboard/matriculas": "matriculas",
  "/dashboard/kardex": "kardex",
  "/dashboard/grados": "grados",
  "/dashboard/materias": "materias",
  "/dashboard/niveles-turnos": "niveles_turnos",
  "/dashboard/periodos": "periodos",
  "/dashboard/gestion-educativa": "gestion_educativa",
  "/dashboard/planificacion/carga": "docentes",
  "/dashboard/asignaciones": "docentes",
  "/dashboard/planificacion/horario": "horarios",
  "/dashboard/horarios": "horarios",
  "/dashboard/calificaciones": "calificaciones",
  "/dashboard/calificaciones/libro": "calificaciones",
  "/dashboard/asistencias": "asistencias",
  "/dashboard/competencias": "competencias",
  "/dashboard/docentes": "docentes",
  "/dashboard/personal-administrativo": "personal_administrativo",
  "/dashboard/padres": "padres",
  "/dashboard/auxiliares": "permisos_auxiliares",
  "/dashboard/bibliotecarios": "bibliotecarios",
  "/dashboard/usuarios": "usuarios",
  "/dashboard/permisos-auxiliares": "permisos_auxiliares",
  "/dashboard/mis-permisos": "permisos_auxiliares",
  "/dashboard/biblioteca": "biblioteca",
  "/dashboard/biblioteca/estadisticas": "prestamos",
  "/dashboard/estudiante/biblioteca": "biblioteca",
  "/dashboard/prestamos": "prestamos",
  "/dashboard/auditoria": "auditoria",
  "/dashboard/roles-permisos": "roles_permisos",
  "/dashboard/configuraciones": "configuraciones",
  "/dashboard/instituciones": "instituciones",
  "/dashboard/elecciones": "elecciones",
  "/dashboard/elecciones-admin": "elecciones",
  "/dashboard/chat": "chat",
  "/dashboard/chat-admin": "chat_supervision",
  "/dashboard/docente/competencias": "calificaciones",
  "/dashboard/docente/actividades": "calificaciones",
};

const SECCION_POR_RUTA: Record<string, string> = {
  "/dashboard/matriculas": "Académico",
  "/dashboard/estudiantes": "Académico",
  "/dashboard/kardex": "Académico",
  "/dashboard/grados": "Académico",
  "/dashboard/materias": "Académico",
  "/dashboard/periodos": "Académico",
  "/dashboard/niveles-turnos": "Académico",
  "/dashboard/gestion-educativa": "Académico",
  "/dashboard/asignaciones": "Planificación",
  "/dashboard/horarios": "Planificación",
  "/dashboard/planificacion": "Planificación",
  "/dashboard/docente/mis-clases": "Docencia",
  "/dashboard/docente/mis-estudiantes": "Docencia",
  "/dashboard/docente/llamar-lista": "Docencia",
  "/dashboard/docente/competencias": "Docencia",
  "/dashboard/docente/actividades": "Docencia",
  "/dashboard/docente/tutor": "Docencia",
  "/dashboard/calificaciones": "Evaluación",
  "/dashboard/calificaciones/libro": "Evaluación",
  "/dashboard/asistencias": "Evaluación",
  "/dashboard/competencias": "Evaluación",
  "/dashboard/mis-calificaciones": "Mi información",
  "/dashboard/estudiante/mis-calificaciones": "Mi información",
  "/dashboard/estudiante/mis-clases": "Mi información",
  "/dashboard/estudiante/mis-asistencias": "Mi información",
  "/dashboard/padre/mis-hijos": "Mis hijos",
  "/dashboard/padre/calificaciones": "Mis hijos",
  "/dashboard/padre/hijos": "Mis hijos",
  "/dashboard/padre/horarios": "Mis hijos",
  "/dashboard/docentes": "Personas y cuentas",
  "/dashboard/personal-administrativo": "Personas y cuentas",
  "/dashboard/padres": "Personas y cuentas",
  "/dashboard/auxiliares": "Personas y cuentas",
  "/dashboard/bibliotecarios": "Personas y cuentas",
  "/dashboard/usuarios": "Personas y cuentas",
  "/dashboard/permisos-auxiliares": "Personas y cuentas",
  "/dashboard/mis-permisos": "Mi cuenta",
  "/dashboard/biblioteca": "Biblioteca",
  "/dashboard/prestamos": "Biblioteca",
  "/dashboard/biblioteca/estadisticas": "Biblioteca",
  "/dashboard/estudiante/biblioteca": "Biblioteca",
  "/dashboard/instituciones": "Institución",
  "/dashboard/elecciones": "Institución",
  "/dashboard/elecciones-admin": "Institución",
  "/dashboard/chat": "Comunicación",
  "/dashboard/chat-admin": "Comunicación",
  "/dashboard/auditoria": "Sistema",
  "/dashboard/roles-permisos": "Sistema",
};

const ORDEN_SECCIONES = [
  "",
  "Académico",
  "Evaluación",
  "Docencia",
  "Mi información",
  "Mis hijos",
  "Personas y cuentas",
  "Biblioteca",
  "Comunicación",
  "Institución",
  "Sistema",
  "Mi cuenta",
];

const ALIAS_DE_RUTA: Record<string, string> = {
  "/dashboard/padre/hijos": "/dashboard/padre/mis-hijos",
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { user } = useAuth();
  const { modulos, loading: modulosLoading } = useModulosActivos();

  // Solo la ruta más específica queda resaltada. Así "Libro de notas"
  // (/calificaciones/libro) no marca también "Calificaciones".
  const esItemActivo = (href: string) => {
    if (!pathname) return false;

    const candidatos = menuItems
      .map((item) => item.href)
      .filter((ruta) =>
        ruta === "/dashboard"
          ? pathname === ruta
          : pathname === ruta || pathname.startsWith(`${ruta}/`),
      );

    const alias = Object.entries(ALIAS_DE_RUTA).find(
      ([prefijo]) => pathname === prefijo || pathname.startsWith(`${prefijo}/`),
    );

    if (alias) {
      candidatos.push(alias[1]);
    }

    if (candidatos.length === 0) return false;

    const rutaGanadora = candidatos.reduce((masLarga, ruta) =>
      ruta.length > masLarga.length ? ruta : masLarga,
    );

    return href === rutaGanadora;
  };

  // Los módulos de gestión se muestran según permisos; las rutas personales
  // conservan su rol de identidad y sus reglas de pertenencia.
  const visibleMenuItems = menuItems.filter((item) => {
    if (!user) return false;
    if (item.href === "/dashboard") return true;

    const moduloPermiso = MODULO_POR_RUTA[item.href];
    const tienePermiso = moduloPermiso
      ? (user.permisos?.[moduloPermiso]?.includes("view") ?? false)
      : false;
    const tieneRol = item.roles.includes(user.role as UserRole);

    if (moduloPermiso ? !tienePermiso : !tieneRol) return false;

    // Si el item tiene un módulo asociado, verificar si está activo
    if (item.modulo && !modulosLoading) {
      return modulos[item.modulo] === true;
    }

    return true;
  });

  // Agrupar por sección conservando el orden en que aparecen
  const secciones = (() => {
    const grupos = new Map<string, typeof visibleMenuItems>();

    visibleMenuItems.forEach((item) => {
      const titulo = SECCION_POR_RUTA[item.href] ?? "";
      const lista = grupos.get(titulo) ?? [];
      lista.push(item);
      grupos.set(titulo, lista);
    });

    return Array.from(grupos, ([titulo, items]) => ({ titulo, items })).sort(
      (a, b) => {
        const posicionA = ORDEN_SECCIONES.indexOf(a.titulo);
        const posicionB = ORDEN_SECCIONES.indexOf(b.titulo);

        return (
          (posicionA === -1 ? ORDEN_SECCIONES.length : posicionA) -
          (posicionB === -1 ? ORDEN_SECCIONES.length : posicionB)
        );
      },
    );
  })();

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-white shadow-xl z-30 w-64 sm:w-72 lg:w-64 transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header con Logo */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b bg-gray-50">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Logo del Colegio */}
              <div className="flex-shrink-0">
                <Image
                  src="/logo-colegio.png"
                  alt="Logo I.E. Túpac Amaru"
                  width={2400}
                  height={2400}
                  className="h-12 w-12 sm:h-14 sm:w-14 object-contain"
                />
              </div>

              {/* Título y Rol */}
              <div className="flex-1 min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[#04ADBF] leading-tight truncate">
                  I.E. N° 51006
                </h2>
                <p className="text-xs font-semibold text-gray-700 truncate">
                  Túpac Amaru
                </p>
                {user && (
                  <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 capitalize truncate">
                    {user.role === "admin" && "Administrador"}
                    {user.role === "auxiliar" && "Auxiliar"}
                    {user.role === "docente" && "Docente"}
                    {user.role === "padre" && "Padre de Familia"}
                    {user.role === "estudiante" && "Estudiante"}
                    {user.role === "bibliotecario" && "Bibliotecario"}
                  </p>
                )}
              </div>
            </div>

            {/* Botón cerrar mobile */}
            <button
              onClick={onClose}
              className="lg:hidden flex-shrink-0 text-gray-600 hover:text-gray-800 p-1"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-3 sm:p-4 overflow-y-auto">
            {secciones.map((seccion) => (
              <div
                key={seccion.titulo || "principal"}
                className="mb-4 last:mb-0"
              >
                {seccion.titulo && (
                  <p className="px-3 sm:px-4 mb-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    {seccion.titulo}
                  </p>
                )}
                <ul className="space-y-1.5 sm:space-y-2">
                  {seccion.items.map((item) => {
                    const isActive = esItemActivo(item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg transition-all duration-200 ${
                            isActive
                              ? "bg-[#04ADBF] text-white shadow-md scale-[1.02]"
                              : "text-gray-700 hover:bg-[#F2F0CE] hover:scale-[1.01]"
                          }`}
                          onClick={() => onClose()}
                        >
                          <span className="flex-shrink-0">{item.icon}</span>
                          <span className="font-medium text-sm sm:text-base truncate">
                            {item.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Footer */}
          <div className="p-3 sm:p-4 border-t bg-gray-50">
            <p className="text-[10px] sm:text-xs text-gray-500 text-center leading-tight">
              © {new Date().getFullYear()} I.E. N° 51006
              <br className="sm:hidden" /> Túpac Amaru
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
