export type UserRole = "admin" | "user";

export function getUserRole(token: string | null): UserRole | null {
  const encodedPayload = token?.split(".")[1];
  if (!encodedPayload) {
    return null;
  }

  const base64Payload = encodedPayload
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(encodedPayload.length / 4) * 4, "=");

  let claims: unknown;
  try {
    claims = JSON.parse(atob(base64Payload));
  } catch (error) {
    if (
      error instanceof SyntaxError ||
      (typeof DOMException !== "undefined" && error instanceof DOMException)
    ) {
      return null;
    }
    throw error;
  }

  if (typeof claims !== "object" || claims === null || Array.isArray(claims)) {
    return null;
  }

  const role = (claims as Record<string, unknown>).role;
  return role === "admin" || role === "user" ? role : null;
}
