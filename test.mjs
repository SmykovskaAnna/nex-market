import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import http from "node:http";
import { once } from "node:events";
test("private access, roles, concurrent updates", async (t) => {
  const origin = "https://nex.example";
  Object.assign(process.env, {
    BIND_HOST: "127.0.0.1",
    PORT: "0",
    DATA_DIR: mkdtempSync(join(tmpdir(), "nex-")),
    BASE_URL: origin,
    CLIENT_ID: "mock",
    CLIENT_SECRET: "mock",
    EDITORS: "1",
    VIEWERS: "2",
  });
  let server;
  const create = http.createServer;
  http.createServer = (...args) => (server = create(...args));
  await import("./server.mjs");
  http.createServer = create;
  t.after(() => server.close());
  if (!server.listening) await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const request = (path, opts = {}) =>
    fetch(base + path, { redirect: "manual", ...opts });
  assert.equal((await request("/api/data")).status, 401);
  assert.equal((await request("/app.js")).status, 401);
  const original = global.fetch;
  let id;
  global.fetch = async (url, opts) =>
    url.startsWith(base)
      ? original(url, opts)
      : Response.json(
          url.includes("access_token") ? { access_token: "mock" } : { id },
        );
  t.after(() => (global.fetch = original));
  const session = (r) => r.headers.get("set-cookie").split(";")[0];
  async function login(uid) {
    id = uid;
    const r = await request("/login");
    const state = new URL(r.headers.get("location")).searchParams.get("state");
    return request("/callback?code=mock&state=" + state, {
      headers: { cookie: session(r) },
    });
  }
  assert.equal((await login(3)).status, 403);
  const viewer = session(await login(2)),
    editor = session(await login(1));
  const snapshot = await (
    await request("/api/data", { headers: { cookie: viewer } })
  ).json();
  assert.equal(snapshot.editable, false);
  const write = (cookie) =>
    request("/api/data", {
      method: "PUT",
      headers: { cookie, origin, "content-type": "application/json" },
      body: JSON.stringify(snapshot),
    });
  assert.equal((await write(viewer)).status, 403);
  assert.equal((await write(editor)).status, 200);
  assert.equal((await write(editor)).status, 409);
});
