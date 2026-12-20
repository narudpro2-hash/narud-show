import { randomUUID } from "node:crypto";
import type { Db } from "../db";

export type User = {
  id: string;
  email: string;
  passwordHash: string;
  stageName: string;
  slug: string;
  bio: string;
  city: string;
  pixKey: string;
  createdAt: string;
};

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  stage_name: string;
  slug: string;
  bio: string;
  city: string;
  pix_key: string;
  created_at: string;
};

export type CreateUserInput = {
  email: string;
  passwordHash: string;
  stageName: string;
  slug: string;
};

export type UpdateProfileInput = {
  stageName: string;
  slug: string;
  bio: string;
  city: string;
  pixKey: string;
};

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    stageName: row.stage_name,
    slug: row.slug,
    bio: row.bio,
    city: row.city,
    pixKey: row.pix_key,
    createdAt: row.created_at,
  };
}

export function findUserById(db: Db, id: string): User | null {
  const row = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(id) as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function findUserByEmail(db: Db, email: string): User | null {
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email.trim().toLowerCase()) as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function findUserBySlug(db: Db, slug: string): User | null {
  const row = db
    .prepare("SELECT * FROM users WHERE slug = ?")
    .get(slug.trim().toLowerCase()) as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function isSlugTaken(db: Db, slug: string, exceptUserId?: string): boolean {
  const row = exceptUserId
    ? db
        .prepare("SELECT 1 AS found FROM users WHERE slug = ? AND id <> ?")
        .get(slug, exceptUserId)
    : db.prepare("SELECT 1 AS found FROM users WHERE slug = ?").get(slug);
  return Boolean(row);
}

export function createUser(db: Db, input: CreateUserInput): User {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, password_hash, stage_name, slug, bio, city, pix_key, created_at)
     VALUES (?, ?, ?, ?, ?, '', '', '', ?)`,
  ).run(
    id,
    input.email.trim().toLowerCase(),
    input.passwordHash,
    input.stageName,
    input.slug,
    new Date().toISOString(),
  );
  return findUserById(db, id) as User;
}

export function updateUserProfile(
  db: Db,
  userId: string,
  input: UpdateProfileInput,
): User | null {
  const result = db
    .prepare(
      `UPDATE users
       SET stage_name = ?, slug = ?, bio = ?, city = ?, pix_key = ?
       WHERE id = ?`,
    )
    .run(input.stageName, input.slug, input.bio, input.city, input.pixKey, userId);
  if (Number(result.changes) === 0) return null;
  return findUserById(db, userId);
}

/** Troca o hash da senha do usuário. Retorna false se o usuário não existir. */
export function updateUserPassword(
  db: Db,
  userId: string,
  passwordHash: string,
): boolean {
  const result = db
    .prepare("UPDATE users SET password_hash = ? WHERE id = ?")
    .run(passwordHash, userId);
  return Number(result.changes) > 0;
}
