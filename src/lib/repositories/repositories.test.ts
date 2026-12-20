import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "../db";
import {
  countPendingRequests,
  createRequest,
  getPublicRequestStatuses,
  listRequestsByUser,
  updateRequestStatus,
} from "./requests";
import {
  createSession,
  deleteSession,
  findUserBySessionToken,
} from "./sessions";
import {
  countSongs,
  createSong,
  deleteSong,
  listSongsByUser,
  updateSong,
} from "./songs";
import { createTip, listTipsByUser, tipsSummary, updateTipStatus } from "./tips";
import {
  createUser,
  findUserByEmail,
  findUserBySlug,
  isSlugTaken,
  updateUserProfile,
} from "./users";

let db: Db;

beforeEach(() => {
  db = createDb(":memory:");
});

function makeUser(
  email = "musico@exemplo.com",
  stageName = "Banda Teste",
  slug = "banda-teste",
) {
  return createUser(db, { email, passwordHash: "hash", stageName, slug });
}

function makeSong(userId: string, title = "Evidências", active = true) {
  return createSong(db, userId, {
    title,
    artist: "Chitãozinho & Xororó",
    category: "Sertanejo",
    notes: "",
    referenceUrl: "",
    active,
  });
}

describe("users", () => {
  it("cria e busca por e-mail (sem diferenciar maiúsculas) e por slug", () => {
    const user = makeUser("Musico@Exemplo.com", "Banda Teste", "banda-teste");

    expect(findUserByEmail(db, "musico@exemplo.com")?.id).toBe(user.id);
    expect(findUserByEmail(db, " MUSICO@EXEMPLO.COM ")?.id).toBe(user.id);
    expect(findUserBySlug(db, "banda-teste")?.id).toBe(user.id);
    expect(findUserBySlug(db, "nao-existe")).toBeNull();
  });

  it("detecta slug em uso, ignorando o próprio usuário quando informado", () => {
    const user = makeUser();
    expect(isSlugTaken(db, "banda-teste")).toBe(true);
    expect(isSlugTaken(db, "banda-teste", user.id)).toBe(false);
    expect(isSlugTaken(db, "outro-slug")).toBe(false);
  });

  it("atualiza o perfil do músico", () => {
    const user = makeUser();
    const updated = updateUserProfile(db, user.id, {
      stageName: "Novo Nome",
      slug: "novo-nome",
      bio: "Bio nova",
      city: "Curitiba",
      pixKey: "pix@exemplo.com",
    });

    expect(updated).toMatchObject({
      stageName: "Novo Nome",
      slug: "novo-nome",
      bio: "Bio nova",
      city: "Curitiba",
      pixKey: "pix@exemplo.com",
    });
    expect(updateUserProfile(db, "id-inexistente", {
      stageName: "X",
      slug: "x-show",
      bio: "",
      city: "",
      pixKey: "",
    })).toBeNull();
  });
});

describe("songs", () => {
  it("cadastra, lista (todas ou só ativas) e conta músicas", () => {
    const user = makeUser();
    makeSong(user.id, "Evidências", true);
    makeSong(user.id, "Anunciação", true);
    const hidden = makeSong(user.id, "Rascunho", false);

    const all = listSongsByUser(db, user.id);
    expect(all).toHaveLength(3);

    const active = listSongsByUser(db, user.id, { activeOnly: true });
    expect(active).toHaveLength(2);
    expect(active.some((song) => song.id === hidden.id)).toBe(false);

    expect(countSongs(db, user.id)).toEqual({ total: 3, active: 2 });
  });

  it("edita e exclui apenas músicas do próprio usuário", () => {
    const owner = makeUser("dono@exemplo.com", "Dono", "dono");
    const other = makeUser("outro@exemplo.com", "Outro", "outro");
    const song = makeSong(owner.id, "Tempo Perdido");

    const input = {
      title: "Tempo Perdido (acústico)",
      artist: "Legião Urbana",
      category: "Rock",
      notes: "Versão lenta",
      referenceUrl: "",
      active: false,
    };

    expect(updateSong(db, other.id, song.id, input)).toBeNull();
    expect(deleteSong(db, other.id, song.id)).toBe(false);

    const updated = updateSong(db, owner.id, song.id, input);
    expect(updated).toMatchObject({
      title: "Tempo Perdido (acústico)",
      active: false,
      notes: "Versão lenta",
    });

    expect(deleteSong(db, owner.id, song.id)).toBe(true);
    expect(listSongsByUser(db, owner.id)).toHaveLength(0);
  });
});

describe("requests", () => {
  it("cria pedidos, altera status e conta pendentes", () => {
    const user = makeUser();
    const song = makeSong(user.id);
    const other = makeUser("outro@exemplo.com", "Outro", "outro");

    const first = createRequest(db, {
      userId: user.id,
      songId: song.id,
      songTitle: song.title,
      songArtist: song.artist,
      guestName: "Ana",
      message: "Em homenagem à minha esposa",
    });
    const second = createRequest(db, {
      userId: user.id,
      songTitle: "Sugestão Livre",
    });

    expect(first.status).toBe("pendente");
    expect(first.songId).toBe(song.id);
    expect(listRequestsByUser(db, user.id)).toHaveLength(2);
    expect(countPendingRequests(db, user.id)).toBe(2);

    expect(updateRequestStatus(db, other.id, first.id, "na_fila")).toBeNull();
    const updated = updateRequestStatus(db, user.id, first.id, "na_fila");
    expect(updated?.status).toBe("na_fila");
    expect(countPendingRequests(db, user.id)).toBe(1);

    expect(updateRequestStatus(db, user.id, second.id, "recusado")?.status).toBe(
      "recusado",
    );
    expect(countPendingRequests(db, user.id)).toBe(0);
  });

  it("expõe ao público apenas o status mínimo dos pedidos do próprio show", () => {
    const user = makeUser();
    const other = makeUser("outro@exemplo.com", "Outro", "outro");
    const mine = createRequest(db, { userId: user.id, songTitle: "Minha" });
    const theirs = createRequest(db, { userId: other.id, songTitle: "De outro" });

    updateRequestStatus(db, user.id, mine.id, "tocando");

    const publicStatuses = getPublicRequestStatuses(db, user.id, [mine.id, theirs.id]);
    expect(publicStatuses).toHaveLength(1);
    expect(publicStatuses[0]).toMatchObject({
      id: mine.id,
      songTitle: "Minha",
      status: "tocando",
    });
  });
});

describe("tips", () => {
  it("registra gorjeta, confirma recebimento e soma os valores", () => {
    const user = makeUser();
    const other = makeUser("outro@exemplo.com", "Outro", "outro");

    const first = createTip(db, {
      userId: user.id,
      amountCents: 1000,
      guestName: "Ana",
      message: "Show incrível!",
    });
    const second = createTip(db, { userId: user.id, amountCents: 2500 });

    expect(first.status).toBe("informada");
    expect(first.receivedAt).toBeNull();
    expect(tipsSummary(db, user.id)).toEqual({
      totalCents: 3500,
      receivedCents: 0,
      count: 2,
    });

    expect(updateTipStatus(db, other.id, first.id, "recebida")).toBeNull();

    const received = updateTipStatus(db, user.id, first.id, "recebida");
    expect(received?.status).toBe("recebida");
    expect(received?.receivedAt).not.toBeNull();
    expect(tipsSummary(db, user.id)).toEqual({
      totalCents: 3500,
      receivedCents: 1000,
      count: 2,
    });

    const reverted = updateTipStatus(db, user.id, first.id, "informada");
    expect(reverted?.receivedAt).toBeNull();
    expect(listTipsByUser(db, user.id)).toHaveLength(2);
    expect(second.status).toBe("informada");
  });
});

describe("sessions", () => {
  it("cria, consulta enquanto válida, expira e remove sessões", () => {
    const user = makeUser();
    const future = new Date(Date.now() + 60_000).toISOString();

    createSession(db, { tokenHash: "token-1", userId: user.id, expiresAt: future });
    expect(findUserBySessionToken(db, "token-1")?.id).toBe(user.id);
    expect(findUserBySessionToken(db, "outro-token")).toBeNull();

    // Sessão expirada não é retornada
    expect(
      findUserBySessionToken(db, "token-1", new Date(Date.now() + 120_000).toISOString()),
    ).toBeNull();

    deleteSession(db, "token-1");
    expect(findUserBySessionToken(db, "token-1")).toBeNull();
  });
});
