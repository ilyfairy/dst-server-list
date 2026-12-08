/** 请求后端接口. 全部是 POST, 返回 JSON; 失败时抛 ApiError, 被取消时抛 AbortError */
const base = import.meta.env.BASE_API ?? "https://api.dstserverlist.top/";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

export async function post<T>(
  path: string,
  options: {
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const url = new URL(path, base);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value != null) url.searchParams.set(key, String(value));
  }
  // 30 秒没响应算失败; 调用方传的 signal 也能取消
  const timeout = AbortSignal.timeout(30_000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    });
  } catch (e) {
    if (options.signal?.aborted) throw e; // 调用方取消, 原样抛出
    if (timeout.aborted) throw new ApiError("timeout", 0);
    throw new ApiError("network", 0);
  }

  let data: (T & { Code?: number; Error?: string }) | null = null;
  try {
    data = await response.json();
  } catch {
    /* 不是 JSON */
  }
  if (!response.ok || data == null || (data.Code != null && data.Code !== 200)) {
    throw new ApiError(data?.Error ?? response.statusText ?? "error", data?.Code ?? response.status);
  }
  return data;
}
