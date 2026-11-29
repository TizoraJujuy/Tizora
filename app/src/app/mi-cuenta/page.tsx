"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { bearer, type Session } from "@/features/auth/auth";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { ApiError, requestApi } from "@/shared/lib/api";
import { formatUsdMinor, parseUsdMinor } from "@/shared/lib/usd";

type Donation = { id: string; status: "WAITING" | "ASSIGNED" | "CREDITED_DEMO"; campaignId: string | null; netUsdMinor: string; message: string | null };
const donationLabels = { WAITING: "En espera", ASSIGNED: "Asignado", CREDITED_DEMO: "Acreditado" };

export default function AccountPage() {
  const { session } = useAuth();
  if (!session) return <Card title="Mi cuenta"><Link className="text-primary underline" href="/login">Ingresá para continuar</Link></Card>;
  if (session.user.role === "ADMIN") return <Card title="Mi cuenta"><Link className="text-primary underline" href="/admin">Abrir administración</Link></Card>;
  return session.user.role === "DONOR"
    ? <MyDonations key={session.user.id} session={session} />
    : <SchoolCampaign key={session.user.id} session={session} />;
}

function MyDonations({ session }: { session: Session }) {
  const requestKey = useRef<{ amount: string; key: string } | null>(null);
  const [donations, setDonations] = useState<Donation[] | null>(null);
  const [allFunded, setAllFunded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    Promise.all([
      requestApi("/campaigns/availability", { signal: abort.signal }).then((r) => r.json()),
      requestApi("/me/donations", { headers: bearer(session.token), signal: abort.signal }).then((r) => r.json()),
    ]).then(([availability, history]) => { setAllFunded(availability.allFunded); setDonations(history); })
      .catch(() => { if (!abort.signal.aborted) setError("No pudimos cargar tus aportes."); });
    return () => abort.abort();
  }, [session.token]);

  async function enqueue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const amount = parseUsdMinor(String(new FormData(form).get("amount") ?? ""));
    if (!amount) { setError("Ingresá un importe positivo con hasta dos decimales."); return; }
    setBusy(true);
    setError("");
    setMessage("");
    if (requestKey.current?.amount !== amount) requestKey.current = { amount, key: crypto.randomUUID() };
    try {
      const response = await requestApi("/donations/waitlist", {
        method: "POST", headers: { ...bearer(session.token), "Idempotency-Key": requestKey.current.key },
        body: JSON.stringify({ fiatCurrency: "USD", netUsdMinor: amount, accept: true }),
      });
      const receipt: { status: string; message: string | null } = await response.json();
      const history = await requestApi("/me/donations", { headers: bearer(session.token) });
      setDonations(await history.json());
      setMessage(receipt.message ?? (receipt.status === "ASSIGNED" ? "Tu aporte fue asignado." : ""));
      requestKey.current = null;
      form.reset();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "WAITLIST_UNAVAILABLE") {
        setAllFunded(false);
        setError("Ya hay una campaña disponible. Podés elegirla desde el listado.");
      } else {
        setError("No pudimos confirmar el registro. Volvé a intentarlo con el mismo importe.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {allFunded && (
        <Card title="Lista de espera">
          <p className="mb-3 text-sm">Todas las campañas alcanzaron su meta. Podés registrar un aporte para una próxima campaña.</p>
          <form onSubmit={enqueue} className="space-y-3">
            <label className="block text-sm">Importe en USD<input className="control block w-full" name="amount" inputMode="decimal" disabled={busy} required /></label>
            <Button type="submit" isLoading={busy}>Confirmar y quedar en espera</Button>
          </form>
        </Card>
      )}
      <Card title="Mis aportes">
        {donations?.length === 0 && <p>Tip: elegí una campaña para hacer tu primer aporte.</p>}
        {donations && donations.length > 0 && <ul className="divide-y divide-border">
          {donations.map((item) => <li key={item.id} className="py-3">
            <strong>{formatUsdMinor(item.netUsdMinor)}</strong> · {donationLabels[item.status]}
            {item.campaignId && <Link className="ml-2 text-primary underline" href={`/campaigns/${item.campaignId}`}>Ver campaña</Link>}
          </li>)}
        </ul>}
        {message && <p role="status" className="mt-2 text-success">{message}</p>}
        {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
      </Card>
    </div>
  );
}

function SchoolCampaign({ session }: { session: Session }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [campaignId, setCampaignId] = useState<string | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const goalMinor = parseUsdMinor(String(data.get("goal") ?? ""));
    if (!goalMinor) { setError("Ingresá una meta positiva con hasta dos decimales."); return; }
    setBusy(true);
    setError("");
    try {
      const result = await requestApi("/campaigns", {
        method: "POST", headers: bearer(session.token),
        body: JSON.stringify({ title: String(data.get("title") ?? ""), description: String(data.get("description") ?? ""), goalMinor }),
      });
      const campaign: { id: string } = await result.json();
      setCampaignId(campaign.id);
      form.reset();
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 403
        ? "Tu escuela tiene que estar verificada para crear campañas."
        : "No pudimos crear la campaña. Revisá los datos y reintentá.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Crear campaña">
      <form onSubmit={create} className="space-y-3">
        <label className="block text-sm">Título<input className="control block w-full" name="title" required minLength={3} maxLength={80} /></label>
        <label className="block text-sm">Descripción<textarea className="control block w-full" name="description" maxLength={2000} /></label>
        <label className="block text-sm">Meta en USD<input className="control block w-full" name="goal" inputMode="decimal" required /></label>
        <Button type="submit" isLoading={busy}>Crear campaña</Button>
      </form>
      {campaignId && <Link className="mt-3 inline-block text-primary underline" href={`/campaigns/${campaignId}`}>Ver la campaña creada</Link>}
      {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
    </Card>
  );
}
