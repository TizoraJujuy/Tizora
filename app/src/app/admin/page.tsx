"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { bearer, type Session } from "@/features/auth/auth";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { requestApi } from "@/shared/lib/api";
import { formatUsdMinor } from "@/shared/lib/usd";

type School = { id: string; name: string; region: string; verificationStatus: string };
type User = { id: string; name: string; email: string; role: string };
type Stats = { campaignsByStatus: Record<string, number>; totalCreditedMinor: string };
type Dashboard = { schools: School[]; users: User[]; stats: Stats };
const labels: Record<string, string> = { OPEN: "Abiertas", FUNDED: "Financiadas", PURCHASED: "Compradas", DELIVERED: "Entregadas", REPORTED: "Rendidas" };
const schoolLabels: Record<string, string> = { PENDING: "Pendiente", VERIFIED: "Verificada", VERIFIED_DEMO: "Verificada (demo)", REJECTED: "Rechazada" };

export default function AdminPage() {
  const { session } = useAuth();
  if (!session || session.user.role !== "ADMIN") return (
    <Card title="Administración">
      <Link className="text-primary underline" href={session ? "/" : "/login"}>
        {session ? "Volver al inicio" : "Ingresá con una cuenta de administración"}
      </Link>
    </Card>
  );
  return <AdminDashboard key={session.user.id} session={session} />;
}

function AdminDashboard({ session }: { session: Session }) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    const options = { headers: bearer(session.token), signal: abort.signal };
    Promise.all(["schools", "users", "stats"].map(async (path) => (await requestApi(`/admin/${path}`, options)).json()))
      .then(([schools, users, stats]) => setDashboard({ schools, users, stats }))
      .catch(() => { if (!abort.signal.aborted) setError("No pudimos cargar el panel de administración."); });
    return () => abort.abort();
  }, [session.token]);

  async function decide(school: School, verificationStatus: "VERIFIED" | "REJECTED") {
    setBusy(school.id);
    setError("");
    try {
      const response = await requestApi(`/admin/schools/${school.id}/verification`, {
        method: "PATCH", headers: bearer(session.token), body: JSON.stringify({ verificationStatus }),
      });
      const updated: School = await response.json();
      setDashboard((current) => current && { ...current, schools: current.schools.map((item) => item.id === updated.id ? updated : item) });
    } catch {
      setError("No pudimos guardar la decisión. Actualizá el panel y volvé a intentarlo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Administración</h1>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!dashboard && !error && <p role="status">Cargando el panel…</p>}
      {dashboard && (
        <>
          <Card title="Campañas y aportes">
            <p className="font-semibold">{formatUsdMinor(dashboard.stats.totalCreditedMinor)} acreditados</p>
            <dl className="mt-3 flex flex-wrap gap-4 text-sm">
              {Object.entries(dashboard.stats.campaignsByStatus).map(([status, count]) => (
                <div key={status}><dt>{labels[status] ?? status}</dt><dd className="font-semibold">{count}</dd></div>
              ))}
            </dl>
          </Card>
          <Card title="Escuelas">
            <ul className="divide-y divide-border">
              {dashboard.schools.map((school) => (
                <li key={school.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><p className="font-semibold">{school.name}</p><p className="text-sm">{school.region} · {schoolLabels[school.verificationStatus] ?? school.verificationStatus}</p></div>
                  {school.verificationStatus === "PENDING" && (
                    <div className="flex gap-2">
                      <Button disabled={busy !== null} onClick={() => decide(school, "VERIFIED")}>Aprobar</Button>
                      <Button disabled={busy !== null} variant="outline" onClick={() => decide(school, "REJECTED")}>Rechazar</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Usuarios">
            <ul className="divide-y divide-border">
              {dashboard.users.map((user) => (
                <li key={user.id} className="py-3 text-sm"><strong>{user.name}</strong> · {user.email} · {user.role}</li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
