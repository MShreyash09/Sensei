import { OpenUIApiError, OpenUIClient } from "@openuidev/server";
import { envOr } from "./env";

/**
 * There's no sign-in, so each device is its own user: a random id in an httpOnly cookie, minted by
 * /api/frontend-token. Chats are stored under it, so visitors never see each other's history.
 * ponytail: clearing cookies starts a fresh history; add real sign-in if people need it across devices.
 */
export const USER_COOKIE = "sensei_user";
const prefix = envOr("DEMO_USER_ID", "demo-user");

/** This device's user id, or undefined before /api/frontend-token has set the cookie. */
export function deviceUserId(req: Request): string | undefined {
  const id = req.headers
    .get("cookie")
    ?.match(new RegExp(`(?:^|; )${USER_COOKIE}=([0-9a-f-]{36})`))?.[1];
  return id && toUserId(id);
}

/** The stored user id for a device cookie value. */
export const toUserId = (deviceId: string) => `${prefix}-${deviceId}`;

/** Reads THESYS_API_KEY. APP_ID keeps this app's threads apart from other apps on the same key. */
export const openui = new OpenUIClient({ appId: process.env.APP_ID || undefined });

/** Whether the thread is this user's. The id comes from the browser, so check before using it. */
export async function ownsThread(
  threadId: string,
  userId: string,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    return (await openui.conversations.get(threadId, { signal })).userId === userId;
  } catch (error) {
    if (error instanceof OpenUIApiError && error.status === 404) return false;
    throw error;
  }
}
