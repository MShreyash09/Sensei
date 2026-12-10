import { deviceUserId, openui, toUserId, USER_COOKIE } from "@/lib/openui";
import { NextResponse } from "next/server";

/**
 * Mints the short-lived fct_ token the browser uses for the storage plane.
 * The token binds its scope: storage calls are locked to its user_id/app_id.
 * The user is this device (see deviceUserId); a first visit gets a new random id cookie.
 */
export async function POST(req: Request) {
  const existing = deviceUserId(req);
  const newId = existing ? undefined : crypto.randomUUID();
  const userId = existing ?? toUserId(newId!);
  try {
    const { token, expires_at } = await openui.createFrontendToken({ userId });
    const res = NextResponse.json({ token, expires_at });
    if (newId) {
      res.cookies.set(USER_COOKIE, newId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (error) {
    // A missing THESYS_API_KEY has no status: let it surface as is.
    const status = (error as { status?: number }).status;
    if (status === undefined) throw error;
    console.error("[frontend-token] mint failed:", status, (error as Error).message);
    return NextResponse.json({ error: { message: (error as Error).message } }, { status });
  }
}
