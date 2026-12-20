import { z } from "zod";
import { REQUEST_STATUSES, TIP_STATUSES } from "./domain";
import { SLUG_REGEX } from "./slug";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(120, "E-mail muito longo")
  .pipe(z.email("E-mail inválido"));

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres")
  .max(100, "Senha muito longa");

const stageNameSchema = z
  .string()
  .trim()
  .min(2, "Informe o nome artístico")
  .max(60, "Nome artístico muito longo");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    SLUG_REGEX,
    "Endereço inválido: use de 3 a 30 letras minúsculas, números e hífens",
  )
  .refine((slug) => !slug.includes("--"), "Endereço inválido: não use hífens seguidos");

function isHttpUrl(value: string): boolean {
  if (value === "") return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  stageName: stageNameSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe a senha").max(100, "Senha muito longa"),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(20, "Link de redefinição inválido")
    .max(200, "Link de redefinição inválido"),
  password: passwordSchema,
});

export const songSchema = z.object({
  title: z.string().trim().min(1, "Informe o título da música").max(100, "Título muito longo"),
  artist: z.string().trim().max(80, "Artista muito longo").default(""),
  category: z
    .string()
    .trim()
    .min(1, "Informe a categoria")
    .max(30, "Categoria muito longa")
    .default("Outras"),
  notes: z
    .string()
    .trim()
    .max(2000, "Letra/cifra muito longa (máx. 2000 caracteres)")
    .default(""),
  referenceUrl: z
    .string()
    .trim()
    .max(300, "Link muito longo")
    .refine(isHttpUrl, "Link inválido: use http:// ou https://")
    .default(""),
  active: z.boolean().default(true),
});

export const profileSchema = z.object({
  stageName: stageNameSchema,
  slug: slugSchema,
  bio: z.string().trim().max(280, "Bio muito longa (máx. 280 caracteres)").default(""),
  city: z.string().trim().max(60, "Cidade muito longa").default(""),
  pixKey: z
    .string()
    .trim()
    .max(77, "Chave Pix muito longa")
    .refine((value) => value === "" || !/\s/.test(value), "A chave Pix não pode conter espaços")
    .default(""),
});

export const publicRequestSchema = z
  .object({
    songId: z.string().trim().max(60).nullish(),
    songTitle: z.string().trim().max(100, "Nome da música muito longo").default(""),
    guestName: z.string().trim().max(40, "Nome muito longo").default(""),
    message: z
      .string()
      .trim()
      .max(140, "Mensagem muito longa (máx. 140 caracteres)")
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (!data.songId && data.songTitle.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["songTitle"],
        message: "Informe o nome da música que você quer ouvir",
      });
    }
  });

export const tipSchema = z.object({
  amountCents: z
    .number({ error: "Informe um valor para a gorjeta" })
    .int("Valor inválido")
    .min(100, "Gorjeta mínima de R$ 1,00")
    .max(100000, "Gorjeta máxima de R$ 1.000,00"),
  guestName: z.string().trim().max(40, "Nome muito longo").default(""),
  message: z
    .string()
    .trim()
    .max(140, "Mensagem muito longa (máx. 140 caracteres)")
    .default(""),
});

export const requestStatusSchema = z.object({
  status: z.enum(REQUEST_STATUSES, { error: "Status de pedido inválido" }),
});

export const tipStatusSchema = z.object({
  status: z.enum(TIP_STATUSES, { error: "Status de gorjeta inválido" }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type SongInput = z.infer<typeof songSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PublicRequestInput = z.infer<typeof publicRequestSchema>;
export type TipInput = z.infer<typeof tipSchema>;
