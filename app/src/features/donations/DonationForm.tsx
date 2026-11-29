"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthForm } from "@/features/auth/AuthForm";
import { useAuth } from "@/features/auth/AuthProvider";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { ApiError } from "@/shared/lib/api";
import { shortenAddress } from "@/shared/lib/constants";
import { formatUsdMinor, parseUsdMinor } from "@/shared/lib/usd";
import { confirmDonation, pendingDonation, quoteDonation, type DonationQuote } from "./donations";

type Props = { campaignId: string; open: boolean; remainingMinor: string };

export function DonationForm({ campaignId, open, remainingMinor }: Props) {
  const router = useRouter();
  const { session } = useAuth();
  const donorId = session?.user.role === "DONOR" ? session.user.id : undefined;
  const { connected, publicKey } = useWallet();
  const inFlight = useRef(false);
  const attempt = useRef<string | null>(null);
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<DonationQuote | null>(null);
  const [donationMode, setDonationMode] = useState<"anonymous" | "login">("anonymous");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const storageKey = donorId
    ? `tizora:aporte-pendiente:${campaignId}:${donorId}`
    : `tizora:aporte-pendiente:${campaignId}:anon`;

  useEffect(() => {
    attempt.current = null;
    setRetry(false);
    if (!storageKey) return;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const pending = pendingDonation.safeParse(JSON.parse(saved));
      if (!pending.success) return;
      attempt.current = pending.data.key;
      setQuote(pending.data.quote);
      setRetry(true);
    } catch {
      // The current tab can still retry from memory when storage is unavailable.
    }
  }, [storageKey]);

  function storeAttempt(value?: { key: string; quote: DonationQuote }) {
    if (!storageKey) return;
    try {
      if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // Preserve the in-memory retry even when the browser blocks storage.
    }
  }

  async function handleQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || attempt.current || !open) return;
    const minor = parseUsdMinor(amount);
    if (!minor || BigInt(minor) > BigInt(remainingMinor)) {
      setError(`Ingresá un importe positivo de hasta ${formatUsdMinor(remainingMinor)}, con dos decimales como máximo.`);
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      setQuote(await quoteDonation(campaignId, minor));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) router.refresh();
      setError("No pudimos cotizar el aporte. Revisá el saldo disponible y volvé a intentarlo.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function handleConfirm(forceAnonymous = false) {
    if (!quote || inFlight.current) return;
    const isAnonymous = forceAnonymous || (!donorId && donationMode === "anonymous");
    if (!isAnonymous && !donorId) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      attempt.current ??= crypto.randomUUID();
      storeAttempt({ key: attempt.current, quote });
      await confirmDonation(
        campaignId,
        quote,
        attempt.current,
        isAnonymous ? undefined : session?.token
      );
      attempt.current = null;
      storeAttempt();
      setQuote(null);
      setRetry(false);
      setConfirmed(true);
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiError && ["QUOTE_CHANGED", "GOAL_EXCEEDED", "INVALID_STATE"].includes(cause.code ?? "")) {
        attempt.current = null;
        storeAttempt();
        setQuote(null);
        setRetry(false);
        setError("La cotización ya no está vigente. Revisá el saldo y solicitá una nueva.");
        router.refresh();
      } else if (cause instanceof ApiError && cause.status === 401) {
        setError("La sesión venció. Volvé a ingresar para reintentar o doná como anónimo.");
      } else {
        setRetry(true);
        setError("No pudimos confirmar el resultado. Reintentá con la misma solicitud.");
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (!open && !confirmed && !quote && !error) return null;

  return (
    <Card
      title="Aporte simulado"
      description={
        connected && publicKey
          ? `Wallet conectada (opcional): ${shortenAddress(publicKey.toBase58(), 4)} · Devnet`
          : "No necesitás conectar wallet para realizar un aporte simulado."
      }
    >
      {confirmed ? (
        <div className="space-y-3">
          <p role="status" className="rounded-field bg-success-surface p-3 font-medium text-success">Tu aporte simulado quedó acreditado.</p>
          {open && BigInt(remainingMinor) > BigInt(0) && (
            <Button variant="outline" onClick={() => { setAmount(""); setConfirmed(false); }}>
              Hacer otro aporte
            </Button>
          )}
        </div>
      ) : quote ? (
        <div className="space-y-4">
          <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 rounded-field bg-muted p-4 text-sm tabular-nums">
            <dt>Aporte neto</dt><dd>{formatUsdMinor(quote.netFiatMinor)}</dd>
            <dt>Comisión de plataforma</dt><dd>{formatUsdMinor(quote.platformFeeMinor)}</dd>
            <dt>Costo de procesamiento</dt><dd>{formatUsdMinor(quote.processingFeeMinor)}</dd>
            <dt className="font-semibold">Total simulado</dt>
            <dd className="font-semibold">{formatUsdMinor(quote.totalMinor)}</dd>
          </dl>

          {!donorId && (
            <div className="space-y-2 rounded-field border border-border p-3.5 bg-muted/40">
              <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Opciones de donación
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Modo de donación">
                <button
                  type="button"
                  role="radio"
                  aria-checked={donationMode === "anonymous"}
                  onClick={() => setDonationMode("anonymous")}
                  className={`rounded-field p-3 text-left border transition-all cursor-pointer ${
                    donationMode === "anonymous"
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <div className="text-sm font-semibold text-foreground">Donar como anónimo</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {connected && publicKey
                      ? "Aportá con tu wallet sin iniciar sesión (no aparece en el ranking)."
                      : "Aporte directo sin registrarte (no aparece en el ranking)."}
                  </div>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={donationMode === "login"}
                  onClick={() => setDonationMode("login")}
                  className={`rounded-field p-3 text-left border transition-all cursor-pointer ${
                    donationMode === "login"
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <div className="text-sm font-semibold text-foreground">Iniciar sesión para seguir el impacto</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Guardá historial y aparecé con tu nombre en el ranking de donantes.
                  </div>
                </button>
              </div>

              {donationMode === "anonymous" && (
                <p className="text-xs text-muted-foreground pt-1">
                  {connected && publicKey
                    ? `Se registrará como donación anónima asociada a tu wallet ${shortenAddress(publicKey.toBase58(), 4)} en Devnet. Suma a la meta, pero no figura en el ranking.`
                    : "Tu donación suma a la meta de forma anónima, sin quedar vinculada a ninguna cuenta ni figurar en el ranking de donantes."}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(donorId || donationMode === "anonymous") && (
              <Button onClick={() => handleConfirm(donationMode === "anonymous" && !donorId)} isLoading={busy}>
                {retry
                  ? "Reintentar confirmación"
                  : donorId
                    ? `Confirmar ${formatUsdMinor(quote.totalMinor)}`
                    : `Confirmar donación anónima (${formatUsdMinor(quote.totalMinor)})`}
              </Button>
            )}
            {!retry && (
              <Button variant="outline" disabled={busy} onClick={() => setQuote(null)}>Editar importe</Button>
            )}
          </div>

          {!donorId && donationMode === "login" && (
            <div className="pt-2 border-t border-border space-y-2">
              {!session ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Iniciá sesión o creá tu cuenta para asociar este aporte a tu perfil de donante:
                  </p>
                  <AuthForm donorOnly />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Ingresaste con un rol que no es donante. Para registrar el aporte a tu nombre necesitás una cuenta de donante, o bien podés seleccionar &quot;Donar como anónimo&quot; arriba.
                </p>
              )}
            </div>
          )}
        </div>
      ) : open ? (
        <form onSubmit={handleQuote} className="space-y-3">
          <p className="text-sm text-muted-foreground">Disponible para completar la meta {formatUsdMinor(remainingMinor)}.</p>
          <label className="block text-sm font-medium" htmlFor="donation-amount">Aporte neto en USD</label>
          <div className="flex flex-wrap items-end gap-2">
            <input
              id="donation-amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => { setAmount(event.target.value); setError(""); }}
              className="control w-full sm:w-40"
              required
              disabled={busy}
            />
            <Button type="submit" isLoading={busy}>Cotizar aporte</Button>
          </div>
        </form>
      ) : null}
      {error && <p role="alert" className="mt-3 rounded-field bg-error-surface p-3 text-sm text-destructive">{error}</p>}
    </Card>
  );
}
