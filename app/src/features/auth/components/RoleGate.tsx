"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "../AuthProvider";
import type { Session } from "../auth";

export function RoleGate({ roles, children }: {
  roles: readonly Session["user"]["role"][];
  children: ReactNode;
}) {
  const { session, loading } = useAuth();
  const user = session?.user;
  const router = useRouter();
  const loginUrl = "/login";
  const destination = loading ? null : !user ? loginUrl : roles.includes(user.role) ? null : "/";

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  if (loading) return <p role="status">Cargando sesión…</p>;
  if (destination) {
    return (
      <p>
        {user ? "Tu cuenta no tiene acceso a esta página. " : "Esta página requiere iniciar sesión. "}
        <Link href={destination} className="text-primary underline">
          {user ? "Volver al inicio" : "Ir al login"}
        </Link>
      </p>
    );
  }
  return children;
}
