const DEFAULT_HEADERS = {
  Accept: "application/json,text/html;q=0.9,*/*;q=0.8",
  "User-Agent": "Jobsy/0.1 (+personal job search; low-frequency scanner)",
};

export async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 20_000): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        headers: { ...DEFAULT_HEADERS, ...init.headers },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 350));
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Could not fetch ${url}`);
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  return fetchWithTimeout(url, init).then((response) => response.json() as Promise<T>);
}

export async function fetchText(url: string, init?: RequestInit): Promise<string> {
  return fetchWithTimeout(url, init).then((response) => response.text());
}
