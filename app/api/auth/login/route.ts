import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  EMAIL_PATTERN,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { findUserByEmail, toPublicUser } from "@/lib/users";

// Precomputed valid bcrypt hash so missing-user lookups take similar time.
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhuX.rL2F8s8O7X1e7t8dV1j7Z9m6o2H7q";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const rememberMe = body.rememberMe !== false;

  const fieldErrors: Record<string, string> = {};
  if (!email || !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (!password) {
    fieldErrors.password = "Enter your password.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  try {
    const user = await findUserByEmail(email);
    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.passwordHash : DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const publicUser = toPublicUser(user);
    const { token, maxAge } = signSessionToken(publicUser, rememberMe);

    const response = NextResponse.json({ user: publicUser }, { status: 200 });
    setSessionCookie(response, token, maxAge, request);
    return response;
  } catch (error) {
    console.error("[Login API]", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
