import { consumeQuota } from "./_shared/quota.ts";

type NetlifyContext = {
  ip?: string;
};

export default async function handler(
  request: Request,
  context: NetlifyContext
): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "POST", "Cache-Control": "no-store" },
    });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return new Response(JSON.stringify({ code: "invalid_request" }), {
      status: 403,
      headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" },
    });
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return new Response(JSON.stringify({ code: "invalid_request" }), {
      status: 415,
      headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ code: "invalid_request" }), {
      status: 400,
      headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" },
    });
  }
  if (!body || typeof body !== "object" || !("action" in body) || body.action !== "create") {
    return new Response(JSON.stringify({ code: "invalid_request" }), {
      status: 400,
      headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const quotaResponse = await consumeQuota(request, "create", context);
  return quotaResponse ?? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export const config = {
  path: "/quota",
  method: ["POST"],
};
