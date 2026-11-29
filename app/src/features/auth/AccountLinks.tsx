"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { roleLabels } from "./auth";

const style = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline";

export function AccountLinks() {
  const { session, setSession, loading } = useAuth();
  const router = useRouter();
  if (loading) return null;
  if (!session) return <Link className={style} href="/login">Ingresar</Link>;

  const admin = session.user.role === "ADMIN";
  return (
    <div className="flex flex-wrap items-center">
      {session.user.role !== "DONOR" && <Link className={style} href="/campaigns">Gestionar campañas</Link>}
      {session.user.role !== "SCHOOL" && (
        <Link className={style} href={admin ? "/admin" : "/mi-cuenta"}>{admin ? "Administrar" : "Mi cuenta"}</Link>
      )}
      <span className="rounded-field bg-muted px-2 py-1 text-xs text-secondary">{roleLabels[session.user.role]}</span>
      <button className={style} type="button" onClick={() => { setSession(null); router.replace("/login"); }}>
        Cerrar sesión
      </button>
    </div>
  );
}
