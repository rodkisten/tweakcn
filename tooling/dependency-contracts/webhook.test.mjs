import assert from "node:assert/strict";
import test from "node:test";
import { createOptionalWebhook } from "../../lib/uai/optional-webhook.ts";

test("missing secret rejects requests", async () => {
  let initialized = false;

  const handler = createOptionalWebhook(
    () => undefined,
    () => {
      initialized = true;

      return () => new Response("unexpected");
    }
  );

  const response = await handler();

  assert.equal(response.status, 503);
  assert.equal(initialized, false);

  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("blank secret rejects requests", async () => {
  const handler = createOptionalWebhook(
    () => " ",
    () => {
      throw new Error("must not initialize");
    }
  );

  assert.equal((await handler()).status, 503);
});

test("configured secret reaches original handler", async () => {
  const request = new Request("https://example.com/webhook", { method: "POST" });

  const handler = createOptionalWebhook(
    () => "test-only-secret",
    (secret) => {
      assert.equal(secret, "test-only-secret");

      return (received) => {
        assert.equal(received, request);

        return new Response("verified");
      };
    }
  );

  assert.equal(await (await handler(request)).text(), "verified");
});

test("signature rejection is preserved", async () => {
  const handler = createOptionalWebhook(
    () => "test-only-secret",
    () => () =>
      new Response("invalid signature", {
        status: 401,
      })
  );

  assert.equal((await handler()).status, 401);
});

test("secret is resolved at request time", async () => {
  let secret;

  const handler = createOptionalWebhook(
    () => secret,
    () => () => new Response("configured")
  );

  assert.equal((await handler()).status, 503);

  secret = "test-only-secret";

  assert.equal((await handler()).status, 200);

  secret = undefined;

  assert.equal((await handler()).status, 503);
});

test("original handler failures propagate", async () => {
  const handler = createOptionalWebhook(
    () => "test-only-secret",
    () => async () => {
      throw new Error("original failure");
    }
  );

  await assert.rejects(handler(), /original failure/);
});
