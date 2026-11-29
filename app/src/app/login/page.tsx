"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthForm } from "@/features/auth/AuthForm";
import { useAuth } from "@/features/auth/AuthProvider";
import { Card } from "@/shared/components/ui/Card";

export default function LoginPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const role = session?.user.role;
  const destination = role === "ADMIN" ? "/admin" : role === "SCHOOL" ? "/campaigns" : "/mi-cuenta";

  useEffect(() => {
    if (session) router.replace(destination);
  }, [destination, router, session]);

  return (
    <div className="mx-auto max-w-lg">
      <Card title="Ingresar a Tizora">
        {loading ? <p role="status">Cargando sesión…</p> : session
          ? <Link className="text-sm font-semibold text-primary underline" href={destination}>Continuar como {session.user.name}</Link>
          : <AuthForm />}
      </Card>
    </div>
  );
}
