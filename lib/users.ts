import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export type UserRole = "user" | "admin";

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  resetTokenHash: string | null;
  resetTokenExpiresAt: string | null;
  onboardingCompleted?: boolean;
  onboardingCompletedAt?: string | null;
}

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
  onboardingCompleted: boolean;
}

interface UsersFileShape {
  users: StoredUser[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

// Serialize mutations in-process so concurrent requests never overwrite each other.
let writeQueue: Promise<void> = Promise.resolve();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    onboardingCompleted: Boolean(user.onboardingCompleted),
  };
}

async function readStore(): Promise<UsersFileShape> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<UsersFileShape>;
    if (Array.isArray(parsed.users)) {
      return { users: parsed.users };
    }
    return { users: [] };
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return { users: [] };
    }
    throw error;
  }
}

async function writeStore(store: UsersFileShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${USERS_FILE}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempFile, USERS_FILE);
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task, task);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function findUserByEmail(
  email: string
): Promise<StoredUser | null> {
  const normalized = normalizeEmail(email);
  const store = await readStore();
  return store.users.find((u) => u.email === normalized) ?? null;
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  const store = await readStore();
  return store.users.find((u) => u.id === id) ?? null;
}

export async function listPublicUsers(): Promise<PublicUser[]> {
  const store = await readStore();
  return store.users
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toPublicUser);
}

export async function createUser(input: {
  fullName: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<StoredUser> {
  return enqueue(async () => {
    const normalized = normalizeEmail(input.email);
    const store = await readStore();

    if (store.users.some((u) => u.email === normalized)) {
      const conflictError = new Error("EMAIL_EXISTS");
      throw conflictError;
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const resolvedRole: UserRole =
      input.role ?? (adminEmail && normalized === adminEmail ? "admin" : "user");

    const now = new Date().toISOString();
    const user: StoredUser = {
      id: crypto.randomUUID(),
      fullName: input.fullName.trim(),
      email: normalized,
      passwordHash: input.passwordHash,
      role: resolvedRole,
      createdAt: now,
      updatedAt: now,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      onboardingCompleted: false,
      onboardingCompletedAt: null,
    };

    store.users.push(user);
    await writeStore(store);
    return user;
  });
}

export async function markOnboardingComplete(
  userId: string
): Promise<StoredUser | null> {
  return enqueue(async () => {
    const store = await readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;

    const now = new Date().toISOString();
    user.onboardingCompleted = true;
    user.onboardingCompletedAt = user.onboardingCompletedAt ?? now;
    user.updatedAt = now;
    await writeStore(store);
    return user;
  });
}

export async function savePasswordResetToken(
  userId: string,
  rawToken: string,
  ttlMinutes = 30
): Promise<Date | null> {
  return enqueue(async () => {
    const store = await readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;

    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
    user.resetTokenHash = hashResetToken(rawToken);
    user.resetTokenExpiresAt = expiresAt.toISOString();
    user.updatedAt = new Date().toISOString();
    await writeStore(store);
    return expiresAt;
  });
}

export async function consumePasswordResetToken(
  rawToken: string,
  newPasswordHash: string
): Promise<StoredUser | null> {
  return enqueue(async () => {
    const tokenHash = hashResetToken(rawToken);
    const store = await readStore();
    const now = Date.now();

    const user = store.users.find((u) => {
      if (!u.resetTokenHash || !u.resetTokenExpiresAt) return false;
      const expiryMs = Date.parse(u.resetTokenExpiresAt);
      if (Number.isNaN(expiryMs) || expiryMs <= now) return false;

      const expected = Buffer.from(u.resetTokenHash, "hex");
      const actual = Buffer.from(tokenHash, "hex");
      if (expected.length !== actual.length) return false;
      return crypto.timingSafeEqual(expected, actual);
    });

    if (!user) return null;

    user.passwordHash = newPasswordHash;
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    user.updatedAt = new Date().toISOString();
    await writeStore(store);
    return user;
  });
}
