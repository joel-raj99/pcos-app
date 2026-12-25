import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { findUserByEmail, savePasswordResetToken } from "@/lib/users";

const RESET_TTL_MINUTES = 30;
const GENERIC_MESSAGE =
  "If an account exists for that email address, we've prepared a password reset link.";

function resolveAppOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return new URL(request.url).origin;
}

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
  if (!email || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  try {
    const user = await findUserByEmail(email);

    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      await savePasswordResetToken(user.id, rawToken, RESET_TTL_MINUTES);

      const origin = resolveAppOrigin(request);
      const resetUrl = `${origin}/Reset-password?token=${encodeURIComponent(
        rawToken
      )}`;

      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
        expiresMinutes: RESET_TTL_MINUTES,
      });
    }

    // Always return the same generic 200 response to prevent email enumeration.
    return NextResponse.json(
      { ok: true, message: GENERIC_MESSAGE },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Forgot Password API]", error);
    return NextResponse.json(
      { error: "Unable to process your request right now. Please try again." },
      { status: 500 }
    );
  }
}
