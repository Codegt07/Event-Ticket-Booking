const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json();

  if (!response.ok) {
    const responseMessage =
      typeof body === "object" &&
      body !== null &&
      "message" in body
        ? body.message
        : undefined;
    const message =
      typeof responseMessage === "string"
        ? responseMessage
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return body as T;
}

export async function getJson<T>(
  path: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, { signal });
  return readJson<T>(response);
}

export async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return readJson<T>(response);
}
