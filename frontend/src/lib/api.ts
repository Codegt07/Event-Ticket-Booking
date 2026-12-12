const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export type JsonRequestOptions = {
  signal?: AbortSignal;
  accessToken?: string;
};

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
  options: JsonRequestOptions = {}
): Promise<T> {
  const headers = options.accessToken
    ? { Authorization: `Bearer ${options.accessToken}` }
    : undefined;
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers,
    signal: options.signal,
  });
  return readJson<T>(response);
}

export async function postJson<T>(
  path: string,
  payload: unknown,
  options: Pick<JsonRequestOptions, "accessToken"> = {}
): Promise<T> {
  return writeJson<T>("POST", path, payload, options);
}

export async function putJson<T>(
  path: string,
  payload: unknown,
  options: Pick<JsonRequestOptions, "accessToken"> = {}
): Promise<T> {
  return writeJson<T>("PUT", path, payload, options);
}

export async function deleteJson<T>(
  path: string,
  options: Pick<JsonRequestOptions, "accessToken"> = {}
): Promise<T> {
  return writeJson<T>("DELETE", path, undefined, options);
}

async function writeJson<T>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  payload: unknown,
  options: Pick<JsonRequestOptions, "accessToken">
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  return readJson<T>(response);
}
