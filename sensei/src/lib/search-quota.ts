export const DAILY_SEARCH_LIMIT = 15;
const COOKIE = "sensei_free_search";

export function dailySearchQuota(cookies: string, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const prefix = COOKIE + "=" + day + ".";
  const entry = cookies.split(";").map(value => value.trim()).find(value => value.startsWith(prefix));
  const count = entry?.slice(prefix.length);
  const used = count && /^\d+$/.test(count) ? Math.min(Number(count), DAILY_SEARCH_LIMIT) : 0;
  const midnight = new Date(now);
  midnight.setUTCHours(24, 0, 0, 0);
  return {
    remaining: DAILY_SEARCH_LIMIT - used,
    nextCookie: COOKIE + "=" + day + "." + (used + 1) + "; Path=/; SameSite=Lax; Expires=" + midnight.toUTCString(),
  };
}
