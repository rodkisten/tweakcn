import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { themeKeys } from "../../hooks/themes/theme-cache-keys";

const alice = themeKeys.accountList("alice");
const bob = themeKeys.accountList("bob");
const guest = themeKeys.accountList(null);

function setup() {
  const client = new QueryClient();

  client.setQueryData(alice, ["alice-theme"]);
  client.setQueryData(bob, ["bob-theme"]);

  return client;
}

test("accounts and anonymous queries have distinct keys", () => {
  assert.notDeepEqual(alice, bob);
  assert.notDeepEqual(alice, guest);
  assert.notDeepEqual(bob, guest);
});

test("account writes cannot overwrite another account", () => {
  const client = setup();

  client.setQueryData(alice, ["new-theme"]);

  assert.deepEqual(client.getQueryData(bob), ["bob-theme"]);
  assert.equal(client.getQueryData(guest), undefined);
  client.clear();
});

test("optimistic rollback retains the original account key", () => {
  const client = setup();
  const original = client.getQueryData(alice);

  client.setQueryData(alice, []);

  client.setQueryData(alice, original);

  assert.deepEqual(client.getQueryData(alice), ["alice-theme"]);
  assert.deepEqual(client.getQueryData(bob), ["bob-theme"]);
  client.clear();
});

test("account invalidation does not invalidate another account", async () => {
  const client = setup();

  await client.invalidateQueries({
    queryKey: alice,
    refetchType: "none",
  });

  assert.equal(client.getQueryState(alice)?.isInvalidated, true);
  assert.equal(client.getQueryState(bob)?.isInvalidated, false);
  client.clear();
});

test("list prefix preserves broad invalidation", async () => {
  const client = setup();

  await client.invalidateQueries({
    queryKey: themeKeys.lists(),
    refetchType: "none",
  });

  assert.equal(client.getQueryState(alice)?.isInvalidated, true);
  assert.equal(client.getQueryState(bob)?.isInvalidated, true);
  client.clear();
});

test("removing one account leaves other accounts intact", () => {
  const client = setup();

  client.removeQueries({
    queryKey: alice,
    exact: true,
  });

  assert.equal(client.getQueryData(alice), undefined);
  assert.deepEqual(client.getQueryData(bob), ["bob-theme"]);
  client.clear();
});
