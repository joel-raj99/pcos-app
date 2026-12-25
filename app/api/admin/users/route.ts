import { NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { listPublicUsers } from "@/lib/users";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!hasRole(user, ["admin"])) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  const users = await listPublicUsers();
  return NextResponse.json({ users }, { status: 200 });
}
