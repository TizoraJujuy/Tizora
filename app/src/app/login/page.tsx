"use client";

import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/AuthForm";
import { useAuth } from "@/features/auth/AuthProvider";
import type { Session } from "@/features/auth/auth";
import { Card } from "@/shared/components/ui/Card";

const destinations: Record<Session["user"]["role"], string> = {
  ADMIN: "/admin",
  SCHOOL: "/campaigns",
  DONOR: "/mi-cuenta",
};

export default function LoginPage() {
  const { session, loading } = useAuth();

  if (session) redirect(destinations[session.user.role]);

  return (
    <div className="mx-auto max-w-lg">
      <Card title="Ingresar a Tizora">
        {loading ? <p role="status">Cargando sesión…</p> : <AuthForm />}
      </Card>
    </div>
  );
}
