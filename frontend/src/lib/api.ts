const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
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
