export class ProviderError extends Error {
  constructor(public status: number) {
    super(`provider_${status}`);
  }
}

/** One retry on a network error, timeout or 5xx. */
export async function fetchRetry(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return res;
      if (res.status < 500 || attempt > 0) throw new ProviderError(res.status);
    } catch (error) {
      if (error instanceof ProviderError || attempt > 0) throw error;
    }
  }
}
