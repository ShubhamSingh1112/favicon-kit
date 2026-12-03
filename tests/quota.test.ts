import assert from "node:assert/strict";
import test from "node:test";
import handler from "../netlify/functions/quota.ts";

test("quota endpoint accepts only POST requests", async () => {
  const response = await handler(
    new Request("https://faviconkit.test/quota", { method: "GET" }),
    { ip: "203.0.113.10" }
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "POST");
});

test("quota endpoint rejects invalid actions before quota processing", async () => {
  const response = await handler(
    new Request("https://faviconkit.test/quota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "search" }),
    }),
    { ip: "203.0.113.10" }
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { code: "invalid_request" });
});

test("quota endpoint rejects cross-origin creation requests", async () => {
  const response = await handler(
    new Request("https://faviconkit.test/quota", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://attacker.example",
      },
      body: JSON.stringify({ action: "create" }),
    }),
    { ip: "203.0.113.10" }
  );
  assert.equal(response.status, 403);
});

test("quota endpoint requires a JSON request body", async () => {
  const response = await handler(
    new Request("https://faviconkit.test/quota", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ action: "create" }),
    }),
    { ip: "203.0.113.10" }
  );
  assert.equal(response.status, 415);
});

test("creation authorization fails closed if server configuration is missing", async () => {
  const keys = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ANONYMOUS_IP_HMAC_SECRET"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  try {
    const response = await handler(
      new Request("https://faviconkit.test/quota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      }),
      { ip: "203.0.113.10" }
    );
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { code: "quota_service_unavailable" });
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
