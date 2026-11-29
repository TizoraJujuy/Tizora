import { z } from "zod";
import { requestApi } from "@/shared/lib/api";

const userSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  role: z.enum(["ADMIN", "SCHOOL", "DONOR"]),
  schoolId: z.uuid().nullable(),
});
const sessionSchema = z.object({ token: z.string().min(1), user: userSchema });
export type Session = z.infer<typeof sessionSchema>;
type Registration = { role: "SCHOOL" | "DONOR"; name: string; email: string; password: string; schoolName?: string; region?: string };

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function login(email: string, password: string) {
  const response = await requestApi("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  return sessionSchema.parse(await response.json());
}

export const roleLabels: Record<Session["user"]["role"], string> = {
  ADMIN: "Administración",
  SCHOOL: "Escuela",
  DONOR: "Donante",
};

export async function getMe(token: string, signal?: AbortSignal) {
  const response = await requestApi("/auth/me", { headers: bearer(token), signal });
  return userSchema.parse(await response.json());
}

export async function register(input: Registration) {
  const response = await requestApi("/auth/register", { method: "POST", body: JSON.stringify(input) });
  return userSchema.parse(await response.json());
}
