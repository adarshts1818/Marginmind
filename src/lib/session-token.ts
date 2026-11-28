import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "marginmind_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || "dev-only-insecure-secret-change-in-env";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  tokenVersion: number;
  rememberMe?: boolean;
}

export async function signSessionToken(
  payload: SessionPayload,
  rememberMe: boolean = false
): Promise<string> {
  const expiresIn = rememberMe ? "30d" : "24h";
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    tokenVersion: payload.tokenVersion,
    rememberMe,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.tokenVersion !== "number"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      tokenVersion: payload.tokenVersion,
      rememberMe: Boolean(payload.rememberMe),
    };
  } catch {
    return null;
  }
}
