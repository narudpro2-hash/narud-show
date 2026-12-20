import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Entrar",
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/painel");
  return <AuthForm mode="login" />;
}
