// Seed de demonstração para desenvolvimento local.
// Uso: pnpm seed  (cria o show "Banda Horizonte" em /show/banda-horizonte)
// Não rode em produção.
import { hashPassword } from "../src/lib/auth-core.ts";
import { createDb } from "../src/lib/db.ts";
import { createSong } from "../src/lib/repositories/songs.ts";
import {
  createUser,
  findUserByEmail,
  updateUserProfile,
} from "../src/lib/repositories/users.ts";

const dbPath = process.env.NARUD_DB_PATH ?? "data/narud.db";

const DEMO_EMAIL = "demo@narud.show";
const DEMO_PASSWORD = "demo1234";
const DEMO_SLUG = "banda-horizonte";

const songs = [
  {
    title: "Evidências",
    artist: "Chitãozinho & Xororó",
    category: "Sertanejo",
    notes: "Tom original: Eb. Na nossa versão tocamos em F.",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Anunciação",
    artist: "Alceu Valença",
    category: "MPB",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Trem-Bala",
    artist: "Ana Vilela",
    category: "Pop",
    notes: "Versão acústica, começa só no violão.",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Tempo Perdido",
    artist: "Legião Urbana",
    category: "Rock",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Como É Grande o Meu Amor por Você",
    artist: "Roberto Carlos",
    category: "MPB",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Asa Branca",
    artist: "Luiz Gonzaga",
    category: "Forró",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Wonderwall",
    artist: "Oasis",
    category: "Internacional",
    notes: "Capotraste na 2ª casa.",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Velha Infância",
    artist: "Tribalistas",
    category: "MPB",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Pescador de Ilusões",
    artist: "O Rappa",
    category: "Rock",
    notes: "",
    referenceUrl: "",
    active: true,
  },
  {
    title: "Tocando em Frente",
    artist: "Almir Sater",
    category: "MPB",
    notes: "Música de encerramento do show.",
    referenceUrl: "",
    active: true,
  },
];

async function main() {
  const db = createDb(dbPath);

  if (findUserByEmail(db, DEMO_EMAIL)) {
    console.log(`Seed já aplicado: ${DEMO_EMAIL} (show /show/${DEMO_SLUG})`);
    return;
  }

  const user = createUser(db, {
    email: DEMO_EMAIL,
    passwordHash: await hashPassword(DEMO_PASSWORD),
    stageName: "Banda Horizonte",
    slug: DEMO_SLUG,
  });

  updateUserProfile(db, user.id, {
    stageName: "Banda Horizonte",
    slug: DEMO_SLUG,
    bio: "Banda de covers e música autoral. Do sertanejo ao rock, a gente toca o que a plateia pedir!",
    city: "São Paulo",
    pixKey: DEMO_EMAIL,
  });

  for (const song of songs) {
    createSong(db, user.id, song);
  }

  console.log("Seed aplicado com sucesso!");
  console.log(`  Banco:     ${dbPath}`);
  console.log(`  Músico:    ${DEMO_EMAIL} / senha ${DEMO_PASSWORD}`);
  console.log(`  Show:      /show/${DEMO_SLUG}`);
  console.log(`  Músicas:   ${songs.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
