"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

const style = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline";

export function AccountLinks() {
  const { session, setSession } = useAuth();
  if (!session) return <Link className={style} href="/login">Ingresar</Link>;
  return (
    <div className="flex flex-wrap items-center">
      <Link className={style} href={session.user.role === "ADMIN" ? "/admin" : "/mi-cuenta"}>
        {session.user.role === "ADMIN" ? "Administración" : "Mi cuenta"}
      </Link>
      <button className={style} type="button" onClick={() => setSession(null)}>Cerrar sesión</button>
    </div>
  );
}
