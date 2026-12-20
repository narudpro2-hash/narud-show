export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

/** Fetch com JSON e mensagens de erro padronizadas para componentes client. */
export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const { method = "GET", body } = options;
  try {
    const hasBody = body !== undefined;
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(body) : undefined,
    });

    const data = (await res.json().catch(() => null)) as
      | (T & { error?: string })
      | null;

    if (!res.ok) {
      return {
        ok: false,
        error: data?.error ?? "Não foi possível concluir a ação. Tente novamente.",
      };
    }
    return { ok: true, data: data as T };
  } catch {
    return {
      ok: false,
      error: "Falha de conexão. Verifique sua internet e tente novamente.",
    };
  }
}
