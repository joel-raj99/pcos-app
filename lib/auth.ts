import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { findUserById, toPublicUser, type PublicUser, type UserRole } from "./users";

export const SESSION_COOKIE_NAME = "zenvyra_session";
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SHORT_SESSION_SECONDS = 60 * 60 * 24; // 1 day
const LONG_SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: UserRole;
  onboardingCompleted: boolean;
  iat?: number;
  exp?: number;
}

let warnedMissingSecret = false;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "JWT_SECRET environment variable must be set (minimum 16 characters)."
    );
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[Zenvyra Auth] JWT_SECRET is missing; using an ephemeral dev-only secret. Set JWT_SECRET in .env.local."
    );
  }
  return "zenvyra-dev-only-fallback-secret-change-in-env";
}

export function signSessionToken(
  user: PublicUser,
  rememberMe = true
): { token: string; maxAge: number } {
  const maxAge = rememberMe ? LONG_SESSION_SECONDS : SHORT_SESSION_SECONDS;
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    onboardingCompleted: Boolean(user.onboardingCompleted),
  };
  const token = jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: maxAge,
  });
  return { token, maxAge };
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.sub === "string" &&
      typeof decoded.email === "string" &&
      typeof decoded.fullName === "string" &&
      (decoded.role === "user" || decoded.role === "admin")
    ) {
      return {
        sub: decoded.sub,
        email: decoded.email,
        fullName: decoded.fullName,
        role: decoded.role,
        onboardingCompleted: Boolean(decoded.onboardingCompleted),
        iat: typeof decoded.iat === "number" ? decoded.iat : undefined,
        exp: typeof decoded.exp === "number" ? decoded.exp : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  maxAge: number,
  request: Request
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    secure: isHttpsRequest(request),
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request: Request
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isHttpsRequest(request),
  });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  // Re-fetch from the store so deleted users and role changes take effect immediately.
  const user = await findUserById(payload.sub);
  if (!user) return null;

  return toPublicUser(user);
}

export function hasRole(user: PublicUser, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(user.role);
}

export function sanitizeNextPath(rawPath: string | null | undefined): string {
  if (!rawPath) return "/Dashboard";
  if (!rawPath.startsWith("/") || rawPath.startsWith("//")) return "/Dashboard";
  if (rawPath.includes("\\")) return "/Dashboard";
  return rawPath;
}
