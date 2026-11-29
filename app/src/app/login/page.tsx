"use client";

import Link from "next/link";
import { AuthForm } from "@/features/auth/AuthForm";
import { useAuth } from "@/features/auth/AuthProvider";
import { Card } from "@/shared/components/ui/Card";

export default function LoginPage() {
  const { session } = useAuth();
  return (
    <div className="mx-auto max-w-lg">
      <Card title={session ? "Sesión iniciada" : "Ingresar a Tizora"}>
        {session
          ? <Link className="text-sm font-semibold text-primary underline" href={session.user.role === "ADMIN" ? "/admin" : "/mi-cuenta"}>
              Continuar como {session.user.name}
            </Link>
          : <AuthForm />}
      </Card>
    </div>
  );
}
