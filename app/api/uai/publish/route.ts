import { authorizePublisher } from "@/lib/uai/access-auth";

export const runtime = "nodejs";

function json(value: unknown, status: number) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  if (
    request.headers.get("Origin") !==
    "https://uai.migos.club"
  ) {
    return json({ error: "Invalid origin" }, 403);
  }

  if (!(await authorizePublisher(request))) {
    return json({ error: "Unauthorized" }, 401);
  }

  const secret = process.env.UAI_PUBLISH_SECRET;

  if (!secret) {
    return json({
      error: "Publisher not configured",
    }, 503);
  }

  try {
    const reader = request.body?.getReader();

    if (!reader) {
      return json({ error: "Missing body" }, 400);
    }

    const chunks: Uint8Array[] = [];
    let size = 0;

    while (true) {
      const chunk = await reader.read();

      if (chunk.done) break;

      size += chunk.value.byteLength;

      if (size > 65536) {
        await reader.cancel();

        return json({
          error: "Theme too large",
        }, 413);
      }

      chunks.push(chunk.value);
    }

    const body = Buffer.concat(chunks);

    const response = await fetch(
      "https://themes.migos.club/_admin/publish",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
        },
        body,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      },
    );

    return new Response(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return json({
      error: "Publication unavailable",
    }, 503);
  }
}
