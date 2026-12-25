import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  EMAIL_PATTERN,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { createUser, toPublicUser } from "@/lib/users";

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

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const acceptedTerms = body.acceptedTerms === true;

  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 2) {
    fieldErrors.fullName = "Enter your full name (at least 2 characters).";
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (password.length < 8) {
    fieldErrors.password = "Use at least 8 characters for your password.";
  } else if (!/\d/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
    fieldErrors.password = "Add at least one number or symbol.";
  }
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }
  if (!acceptedTerms) {
    fieldErrors.terms =
      "Accept the Terms of Service and Privacy Policy to continue.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await createUser({
      fullName,
      email,
      passwordHash,
    });
    const publicUser = toPublicUser(created);
    const { token, maxAge } = signSessionToken(publicUser, true);

    const response = NextResponse.json({ user: publicUser }, { status: 201 });
    setSessionCookie(response, token, maxAge, request);
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: {
            email: "An account with this email already exists.",
          },
        },
        { status: 409 }
      );
    }

    console.error("[Signup API]", error);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
