import "server-only";

import { io } from "next/cache";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import NextAuth, { type Session } from "next-auth";

import { db } from "@/db";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
  type User,
} from "@/db/schema";
import { authConfig } from "@/lib/auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: {
    strategy: "jwt",
  },
});

export async function getSession(): Promise<Session | null> {
  await io();
  return auth();
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  const [currentUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return currentUser ?? null;
}
