import { claimSchema, investigate } from "@/lib/investigate";
import { dailySearchQuota } from "@/lib/search-quota";
export const maxDuration = 90;
let runs = 0,
  day = "";
export async function POST(req: Request) {
  const quota = dailySearchQuota(req.headers.get("cookie") || "");
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const claim = claimSchema.safeParse(
    (await req.json().catch(() => null))?.claim,
  );
  if (!claim.success)
    return new Response("Review a claim of 5–240 characters.", { status: 400 });
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    runs = 0;
    day = today;
  }
  if (!quota.remaining || runs >= 30)
    return new Response("Daily research limit reached.", { status: 429 });
  runs++;
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(80000)]);
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (value: unknown) => {
          if (!req.signal.aborted)
            controller.enqueue(
              new TextEncoder().encode(JSON.stringify(value) + "\n"),
            );
        };
        try {
          send({
            result: await investigate(claim.data, signal, (lane, state) =>
              send({ lane, state }),
            ),
          });
        } catch (error) {
          send({
            error:
              error instanceof Error
                ? error.message
                : "Could not complete research.",
          });
        } finally {
          controller.close();
        }
      },
    }),
    {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store",
        "Set-Cookie": quota.nextCookie,
      },
    },
  );
}
