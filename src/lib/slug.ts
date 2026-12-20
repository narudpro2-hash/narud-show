export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

/** Converte um texto em slug (minúsculo, sem acentos, apenas letras/números/hífens). */
export function slugify(input: string): string {
  const slug = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  if (slug.length >= 3) return slug;
  const padded = `${slug}-show`.replace(/^-+/, "");
  return padded.length >= 3 ? padded.slice(0, 30).replace(/-+$/g, "") : "show";
}

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug) && !slug.includes("--");
}

/** Gera um slug único a partir de um nome, adicionando sufixo numérico se necessário. */
export function uniqueSlug(
  base: string,
  isTaken: (slug: string) => boolean,
): string {
  const root = slugify(base);
  if (!isTaken(root)) return root;

  for (let i = 2; i < 1000; i++) {
    const suffix = `-${i}`;
    const prefix = root.slice(0, 30 - suffix.length).replace(/-+$/g, "");
    const candidate = `${prefix}${suffix}`;
    if (isValidSlug(candidate) && !isTaken(candidate)) return candidate;
  }
  throw new Error("Não foi possível gerar um endereço único para o show");
}
