import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";

type QuotaAction = "search" | "create";

type NetlifyContext = {
  ip?: string;
};

function normalizeIpPrefix(address: string): string | null {
  const value = address.trim().replace(/^\[|\]$/g, "");
  const family = isIP(value);
  if (family === 4) {
    const octets = value.split(".");
    if (octets.length !== 4) return null;
    return octets.map((octet) => String(Number(octet))).join(".");
  }
  if (family !== 6) return null;

  let ipv6 = value.toLowerCase();
  const ipv4Tail = ipv6.match(/(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (ipv4Tail) {
    const octets = ipv4Tail[1].split(".").map(Number);
    const high = ((octets[0] << 8) | octets[1]).toString(16);
    const low = ((octets[2] << 8) | octets[3]).toString(16);
    ipv6 = ipv6.slice(0, -ipv4Tail[1].length) + `${high}:${low}`;
  }

  const halves = ipv6.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missingWords = 8 - left.length - right.length;
  if (missingWords < 0 || (halves.length === 1 && missingWords !== 0)) return null;
  const words = halves.length === 2
    ? [...left, ...Array(missingWords).fill("0"), ...right]
    : left;
  if (words.length !== 8 || words.some((word) => !/^[\da-f]{1,4}$/.test(word))) return null;

  return `${words.slice(0, 4).map((word) => Number.parseInt(word, 16).toString(16).padStart(4, "0")).join(":")}/64`;
}

function jsonResponse(code: string, status: number): Response {
  return new Response(JSON.stringify({ code }), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export async function consumeQuota(
  request: Request,
  action: QuotaAction,
  context: NetlifyContext,
  domain?: string
): Promise<Response | null> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ipHmacSecret = process.env.ANONYMOUS_IP_HMAC_SECRET;
  if (!supabaseUrl || !serviceRoleKey || !ipHmacSecret || Buffer.byteLength(ipHmacSecret) < 32) {
    console.error("Quota enforcement is unavailable: required server configuration is missing.");
    return jsonResponse("quota_service_unavailable", 503);
  }

  try {
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const authorization = request.headers.get("authorization");
    let subjectKey: string;
    if (authorization) {
      const match = /^Bearer\s+(.+)$/i.exec(authorization);
      if (!match) return jsonResponse("authentication_required", 401);

      const { data, error } = await supabase.auth.getUser(match[1]);
      if (error) {
        if (error.status === 401) return jsonResponse("authentication_required", 401);
        console.error("Could not validate the Supabase session.", error);
        return jsonResponse("quota_service_unavailable", 503);
      }
      if (!data.user) return jsonResponse("authentication_required", 401);
      subjectKey = `user:${data.user.id}`;
    } else {
      const ipPrefix = context.ip ? normalizeIpPrefix(context.ip) : null;
      if (!ipPrefix) {
        console.error("Quota enforcement is unavailable: Netlify did not provide a valid client IP.");
        return jsonResponse("quota_service_unavailable", 503);
      }
      const ipHash = createHmac("sha256", ipHmacSecret).update(ipPrefix).digest("hex");
      subjectKey = `ip:${ipHash}`;
    }

    const { data, error } = await supabase.rpc("consume_favicon_quota", {
      p_action: action,
      p_domain: domain ?? null,
      p_subject_key: subjectKey,
    });
    if (error) {
      console.error("Could not verify favicon usage quota.", error);
      return jsonResponse("quota_service_unavailable", 503);
    }
    if (!data || typeof data !== "object" || !("allowed" in data) || typeof data.allowed !== "boolean") {
      console.error("Quota function returned an invalid response.");
      return jsonResponse("quota_service_unavailable", 503);
    }
    return data.allowed ? null : jsonResponse("quota_exhausted", 429);
  } catch (error) {
    console.error("Quota verification request failed.", error);
    return jsonResponse("quota_service_unavailable", 503);
  }
}
