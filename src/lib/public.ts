import type { User } from "./repositories/users";

/** Dados do músico que podem ir para o navegador (nunca inclui hash de senha). */
export type PublicUser = {
  id: string;
  email: string;
  stageName: string;
  slug: string;
  bio: string;
  city: string;
  hasPixKey: boolean;
  createdAt: string;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    stageName: user.stageName,
    slug: user.slug,
    bio: user.bio,
    city: user.city,
    hasPixKey: user.pixKey !== "",
    createdAt: user.createdAt,
  };
}
