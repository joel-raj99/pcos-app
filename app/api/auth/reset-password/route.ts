import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { consumePasswordResetToken } from "@/lib/users";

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

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!token || token.length < 32) {
    return NextResponse.json(
      { error: "This reset link is invalid or incomplete." },
      { status: 400 }
    );
  }

  const fieldErrors: Record<string, string> = {};
  if (password.length < 8) {
    fieldErrors.password = "Use at least 8 characters for your password.";
  } else if (!/\d/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
    fieldErrors.password = "Add at least one number or symbol.";
  }
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  try {
    const newPasswordHash = await bcrypt.hash(password, 12);
    const updatedUser = await consumePasswordResetToken(token, newPasswordHash);

    if (!updatedUser) {
      return NextResponse.json(
        { error: "This reset link has expired or has already been used." },
        { status: 400 }
      );
    }

    const response = NextResponse.json(
      { ok: true, message: "Your password has been updated. Please sign in." },
      { status: 200 }
    );
    clearSessionCookie(response, request);
    return response;
  } catch (error) {
    console.error("[Reset Password API]", error);
    return NextResponse.json(
      { error: "Unable to reset your password right now. Please try again." },
      { status: 500 }
    );
  }
}
