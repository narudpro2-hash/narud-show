import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "../db";
import {
  countPendingRequests,
  createRequest,
  getPublicRequestStatuses,
  getPublicShowQueue,
  listRequestsByUser,
  updateRequestStatus,
} from "./requests";
import {
  createSession,
  deleteSession,
  deleteSessionsByUser,
  findUserBySessionToken,
} from "./sessions";
import {
  createPasswordReset,
  deletePasswordReset,
  findPasswordReset,
} from "./password-resets";
import {
  closeShowSession,
  listArchivedTipsByUser,
  listShowSessionReports,
} from "./show-sessions";
import {
  countSongs,
  createSong,
  deleteSong,
  findSharedSongByToken,
  listSongsByUser,
  setSongShareToken,
  updateSong,
} from "./songs";
import { createTip, listTipsByUser, tipsSummary, updateTipStatus } from "./tips";
import {
  createUser,
  findUserByEmail,
  findUserById,
  findUserBySlug,
  isSlugTaken,
  updateUserPassword,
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

  it("cria, encontra e revoga o link público de uma música", () => {
    const owner = makeUser("dono@exemplo.com", "Dono", "dono");
    const other = makeUser("outro@exemplo.com", "Outro", "outro");
    const song = makeSong(owner.id, "Tempo Perdido");

    expect(findSharedSongByToken(db, "AbCdEfGh_-123456")).toBeNull();
    expect(song.shareToken).toBeNull();

    const shared = setSongShareToken(db, owner.id, song.id, "AbCdEfGh_-123456");
    expect(shared?.shareToken).toBe("AbCdEfGh_-123456");

    const found = findSharedSongByToken(db, "AbCdEfGh_-123456");
    expect(found?.song.id).toBe(song.id);
    expect(found?.song.title).toBe("Tempo Perdido");
    expect(found?.owner).toEqual({
      stageName: "Dono",
      slug: "dono",
      city: "",
    });

    // Só o dono altera o link.
    expect(
      setSongShareToken(db, other.id, song.id, "OutroToken_-12345"),
    ).toBeNull();
    expect(findSharedSongByToken(db, "AbCdEfGh_-123456")?.song.id).toBe(song.id);

    // Revogar remove o acesso público.
    expect(setSongShareToken(db, owner.id, song.id, null)?.shareToken).toBeNull();
    expect(findSharedSongByToken(db, "AbCdEfGh_-123456")).toBeNull();
  });

  it("impede tokens duplicados (índice único)", () => {
    const owner = makeUser("dono@exemplo.com", "Dono", "dono");
    const first = makeSong(owner.id, "Primeira");
    const second = makeSong(owner.id, "Segunda");

    setSongShareToken(db, owner.id, first.id, "TokenRepetido_12");
    expect(() =>
      setSongShareToken(db, owner.id, second.id, "TokenRepetido_12"),
    ).toThrow();
    expect(findSharedSongByToken(db, "TokenRepetido_12")?.song.id).toBe(first.id);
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

  it("monta a fila pública do palco sem dados pessoais", () => {
    const user = makeUser();
    const other = makeUser("outro@exemplo.com", "Outro", "outro");

    const first = createRequest(db, {
      userId: user.id,
      songTitle: "Primeira",
      songArtist: "Artista A",
      guestName: "Ana",
      message: "mensagem-secreta",
    });
    const second = createRequest(db, { userId: user.id, songTitle: "Segunda" });
    const third = createRequest(db, { userId: user.id, songTitle: "Terceira" });
    createRequest(db, { userId: other.id, songTitle: "De outro" });

    updateRequestStatus(db, user.id, first.id, "tocando");
    updateRequestStatus(db, user.id, second.id, "na_fila");
    updateRequestStatus(db, user.id, third.id, "na_fila");

    const queue = getPublicShowQueue(db, user.id);
    expect(queue.playing).toEqual({
      songTitle: "Primeira",
      songArtist: "Artista A",
    });
    expect(queue.queue).toHaveLength(2);
    expect(queue.queue.map((item) => item.songTitle).sort()).toEqual([
      "Segunda",
      "Terceira",
    ]);
    expect(queue.queue.every((item) => item.songArtist === "")).toBe(true);

    const serialized = JSON.stringify(queue);
    expect(serialized).not.toContain("Ana");
    expect(serialized).not.toContain("mensagem-secreta");

    // Limite aplicado à fila.
    expect(getPublicShowQueue(db, user.id, 1).queue).toHaveLength(1);

    // Depois de encerrar o show, a fila pública fica vazia.
    closeShowSession(db, user.id);
    expect(getPublicShowQueue(db, user.id)).toEqual({
      playing: null,
      queue: [],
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

describe("show sessions", () => {
  it("encerra o show arquivando pedidos e gorjetas", () => {
    const user = makeUser();
    const song = makeSong(user.id);
    const first = createRequest(db, {
      userId: user.id,
      songId: song.id,
      songTitle: song.title,
    });
    createRequest(db, { userId: user.id, songTitle: "Livre" });
    updateRequestStatus(db, user.id, first.id, "concluido");
    const tip = createTip(db, { userId: user.id, amountCents: 1000 });
    createTip(db, { userId: user.id, amountCents: 2500 });
    updateTipStatus(db, user.id, tip.id, "recebida");

    expect(listRequestsByUser(db, user.id)).toHaveLength(2);
    expect(listTipsByUser(db, user.id)).toHaveLength(2);

    const session = closeShowSession(db, user.id);
    expect(session).not.toBeNull();

    expect(listRequestsByUser(db, user.id)).toHaveLength(0);
    expect(listTipsByUser(db, user.id)).toHaveLength(0);
    expect(countPendingRequests(db, user.id)).toBe(0);
    expect(tipsSummary(db, user.id)).toEqual({
      totalCents: 0,
      receivedCents: 0,
      count: 0,
    });

    const reports = listShowSessionReports(db, user.id);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({
      id: session!.id,
      requests: { total: 2, open: 1 },
      tips: { count: 2, totalCents: 3500, receivedCents: 1000 },
    });
    expect(reports[0]!.pendingTips.map((item) => item.amountCents)).toEqual([
      2500,
    ]);
  });

  it("isola usuários e ignora show sem atividade", () => {
    const owner = makeUser("dono@exemplo.com", "Dono", "dono");
    const other = makeUser("outro@exemplo.com", "Outro", "outro");
    createRequest(db, { userId: owner.id, songTitle: "Minha" });
    createRequest(db, { userId: other.id, songTitle: "De outro" });

    expect(closeShowSession(db, owner.id)).not.toBeNull();
    expect(listShowSessionReports(db, other.id)).toHaveLength(0);
    expect(listRequestsByUser(db, other.id)).toHaveLength(1);

    expect(closeShowSession(db, other.id)).not.toBeNull();
    expect(listShowSessionReports(db, other.id)).toHaveLength(1);
    expect(listShowSessionReports(db, owner.id)).toHaveLength(1);

    // Nada em aberto: não cria sessão vazia.
    expect(closeShowSession(db, owner.id)).toBeNull();

    // Novos pedidos depois do fechamento voltam ao painel ao vivo.
    createRequest(db, { userId: owner.id, songTitle: "Nova" });
    expect(listRequestsByUser(db, owner.id)).toHaveLength(1);
    expect(listShowSessionReports(db, owner.id)).toHaveLength(1);
  });

  it("mantém gorjetas arquivadas confirmáveis pelo histórico", () => {
    const user = makeUser();
    const tip = createTip(db, { userId: user.id, amountCents: 1200 });
    closeShowSession(db, user.id);

    expect(updateTipStatus(db, user.id, tip.id, "recebida")?.status).toBe(
      "recebida",
    );

    const reports = listShowSessionReports(db, user.id);
    expect(reports[0]!.tips.receivedCents).toBe(1200);
    expect(reports[0]!.pendingTips).toHaveLength(0);
  });

  it("lista gorjetas arquivadas para exportação, isoladas por usuário", () => {
    const user = makeUser();
    const other = makeUser("outro@exemplo.com", "Outro", "outro");
    createTip(db, { userId: user.id, amountCents: 1000, guestName: "Ana" });
    createTip(db, { userId: user.id, amountCents: 2500, message: "Top!" });
    createTip(db, { userId: other.id, amountCents: 500 });

    const session = closeShowSession(db, user.id)!;
    closeShowSession(db, other.id);

    const archived = listArchivedTipsByUser(db, user.id);
    expect(archived).toHaveLength(2);
    expect(archived.map((tip) => tip.amountCents).sort((a, b) => a - b)).toEqual([
      1000, 2500,
    ]);
    expect(archived.every((tip) => tip.showId === session.id)).toBe(true);
    expect(archived.every((tip) => tip.showEndedAt === session.endedAt)).toBe(
      true,
    );
    expect(archived.find((tip) => tip.amountCents === 1000)?.guestName).toBe(
      "Ana",
    );

    const otherArchived = listArchivedTipsByUser(db, other.id);
    expect(otherArchived).toHaveLength(1);
    expect(otherArchived[0]!.amountCents).toBe(500);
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

  it("encerra todas as sessões do usuário após troca de senha", () => {
    const user = makeUser();
    const future = new Date(Date.now() + 60_000).toISOString();
    createSession(db, { tokenHash: "t1", userId: user.id, expiresAt: future });
    createSession(db, { tokenHash: "t2", userId: user.id, expiresAt: future });

    expect(updateUserPassword(db, user.id, "novo-hash")).toBe(true);
    expect(findUserById(db, user.id)?.passwordHash).toBe("novo-hash");
    expect(updateUserPassword(db, "id-inexistente", "x")).toBe(false);

    deleteSessionsByUser(db, user.id);
    expect(findUserBySessionToken(db, "t1")).toBeNull();
    expect(findUserBySessionToken(db, "t2")).toBeNull();
  });
});

describe("password resets", () => {
  it("cria, valida, expira e invalida tokens", () => {
    const user = makeUser();
    const future = new Date(Date.now() + 60_000).toISOString();

    createPasswordReset(db, {
      tokenHash: "hash-1",
      userId: user.id,
      expiresAt: future,
    });
    expect(findPasswordReset(db, "hash-1")?.userId).toBe(user.id);
    expect(findPasswordReset(db, "hash-2")).toBeNull();

    // Expirado deixa de ser válido.
    expect(
      findPasswordReset(
        db,
        "hash-1",
        new Date(Date.now() + 120_000).toISOString(),
      ),
    ).toBeNull();

    // Um novo token invalida o anterior.
    createPasswordReset(db, {
      tokenHash: "hash-2",
      userId: user.id,
      expiresAt: future,
    });
    expect(findPasswordReset(db, "hash-1")).toBeNull();
    expect(findPasswordReset(db, "hash-2")?.userId).toBe(user.id);

    // Uso único.
    expect(deletePasswordReset(db, "hash-2")).toBe(true);
    expect(deletePasswordReset(db, "hash-2")).toBe(false);
    expect(findPasswordReset(db, "hash-2")).toBeNull();
  });
});
