"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/shared/components/ui/Button";
import { ApiError } from "@/shared/lib/api";
import { useAuth } from "./AuthProvider";
import { login, register } from "./auth";

export function AuthForm({ donorOnly = false }: { donorOnly?: boolean }) {
  const { setSession } = useAuth();
  const emailField = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"DONOR" | "SCHOOL">("DONOR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const registering = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError("");
    try {
      if (registering) {
        await register({
          email, password, role,
          name: String(form.get("name") ?? "").trim(),
          schoolName: role === "SCHOOL" ? String(form.get("schoolName") ?? "").trim() : undefined,
          region: role === "SCHOOL" ? String(form.get("region") ?? "").trim() : undefined,
        });
      }
      const session = await login(email, password);
      if (donorOnly && session.user.role !== "DONOR") {
        setError("Para aportar, ingresá con una cuenta de donante.");
        return;
      }
      setSession(session);
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 401 ? "Usuario o contraseña incorrectos."
        : cause instanceof ApiError && cause.code === "EMAIL_ALREADY_REGISTERED" ? "Ese correo ya está registrado."
        : "No pudimos completar la solicitud. Revisá los datos y volvé a intentarlo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <fieldset disabled={busy} className="space-y-3">
        {registering && (
          <>
            {!donorOnly && <label className="block text-sm">Tipo de cuenta
              <select className="control block w-full" value={role} onChange={(event) => setRole(event.target.value === "SCHOOL" ? "SCHOOL" : "DONOR")}>
                <option value="DONOR">Donante</option>
                <option value="SCHOOL">Escuela</option>
              </select>
            </label>}
            <label className="block text-sm">Nombre<input name="name" className="control block w-full" required maxLength={120} autoComplete="name" /></label>
            {role === "SCHOOL" && (
              <>
                <label className="block text-sm">Escuela<input name="schoolName" className="control block w-full" required maxLength={120} autoComplete="organization" /></label>
                <label className="block text-sm">Provincia o región<input name="region" className="control block w-full" required maxLength={120} /></label>
              </>
            )}
          </>
        )}
        <label className="block text-sm">{registering ? "Correo electrónico" : "Usuario o correo electrónico"}
          <input ref={emailField} name="email" type={registering ? "email" : "text"} autoComplete="username" className="control block w-full" required maxLength={254} />
        </label>
        <label className="block text-sm">Contraseña
          <input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} className="control block w-full"
            required minLength={registering ? 8 : undefined} maxLength={72} />
        </label>
        {!registering && !donorOnly && process.env.NODE_ENV === "development" && (
          <div className="flex flex-wrap gap-2">
            {([
              ["Admin", process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL],
              ["Escuela", process.env.NEXT_PUBLIC_DEMO_SCHOOL_EMAIL],
            ] as const).map(([label, email]) => email && (
              <Button key={label} type="button" variant="outline" onClick={() => {
                if (emailField.current) emailField.current.value = email;
              }}>Usar usuario de {label}</Button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isLoading={busy}>{registering ? "Crear cuenta" : "Ingresar"}</Button>
          <Button type="button" variant="outline" onClick={() => { setMode(registering ? "login" : "register"); setError(""); }}>
            {registering ? "Ya tengo cuenta" : "Registrarme"}
          </Button>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
