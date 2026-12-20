import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Criar meu show",
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/painel");
  return <AuthForm mode="register" />;
}
