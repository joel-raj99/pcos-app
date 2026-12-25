import { NextResponse } from "next/server";
import {
  getSessionUser,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { markOnboardingComplete, toPublicUser } from "@/lib/users";

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const updated = await markOnboardingComplete(sessionUser.id);
  if (!updated) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const publicUser = toPublicUser(updated);
  const { token, maxAge } = signSessionToken(publicUser, true);

  const response = NextResponse.json({ user: publicUser }, { status: 200 });
  setSessionCookie(response, token, maxAge, request);
  return response;
}
