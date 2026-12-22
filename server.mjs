import http from "node:http";
import { randomBytes, createHash } from "node:crypto";
import {
  readFileSync,
  mkdirSync,
  renameSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import valid from "./public/schema.js";
const {
  BASE_URL,
  CLIENT_ID,
  CLIENT_SECRET,
  EDITORS = "",
  VIEWERS = "",
  DATA_DIR = "./storage",
  PORT = 3000,
} = process.env;
// Only GitHub's private forwarded port authenticates the Codespace owner.
const personal =
  process.env.NEX_PRIVATE_CODESPACE === "yes" &&
  process.env.CODESPACES === "true" &&
  process.env.BIND_HOST === "127.0.0.1" &&
  /^[a-z0-9-]+$/.test(process.env.CODESPACE_NAME || "") &&
  BASE_URL === "https://" + process.env.CODESPACE_NAME + "-3000.app.github.dev";
if (
  !personal &&
  (!CLIENT_ID ||
    !CLIENT_SECRET ||
    !/^https:\/\/[^/]+$/.test(BASE_URL) ||
    !EDITORS)
)
  throw Error("Configure HTTPS BASE_URL, CLIENT_ID, CLIENT_SECRET and EDITORS");
const members = (list) =>
  list
    .split(",")
    .map((i) => i.trim())
    .filter((i) => /^\d+$/.test(i));
const editors = members(EDITORS),
  viewers = members(VIEWERS);
if (!personal && !editors.length) throw Error("Use numeric GitHub IDs");
mkdirSync(DATA_DIR, { recursive: true });
const file = DATA_DIR + "/market.json";
let current = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : {
      rev: 0,
      data: {
        demo: false,
        products: [],
        makers: [],
        offers: [],
        suppliers: [],
        quotes: [],
      },
    };
if (!valid(current.data)) throw Error("Invalid database");
const sessions = new Map(),
  random = () => randomBytes(32).toString("base64url");
setInterval(() => {
  for (const [k, v] of sessions) if (v.until < Date.now()) sessions.delete(k);
}, 60000).unref();
const redirect_uri = BASE_URL + "/callback";
const assets = [
  "index.html",
  "app.js",
  "style.css",
  "schema.js",
  "icons.js",
  "data.js",
  "LUCIDE-LICENSE.txt",
];
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    );
    const send = (code, body = "", type = "text/plain; charset=utf-8") => {
      res.writeHead(code, { "Content-Type": type });
      res.end(body);
    };
    const redirect = (location) => {
      res.writeHead(302, { Location: location });
      res.end();
    };
    const cookie = (value, ttl) =>
      res.setHeader(
        "Set-Cookie",
        "__Host-nex=" +
          value +
          "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
          ttl,
      );
    try {
      const { pathname: path, searchParams } = new URL(req.url, BASE_URL);
      if (path === "/health") return send(200, "ok");
      const sid = req.headers.cookie?.match(/(?:^|; )__Host-nex=([\w-]+)/)?.[1];
      if (personal && ["/login", "/logout", "/callback"].includes(path))
        return send(404);
      const session = personal
        ? { editable: true, until: Infinity }
        : sessions.get(sid);
      if (path === "/logout") {
        sessions.delete(sid);
        cookie("", 0);
        return send(
          200,
          'Вы вышли из Nex. <a href="/">Войти снова</a>',
          "text/html; charset=utf-8",
        );
      }
      if (path === "/login") {
        const id = random(),
          state = random(),
          verifier = random();
        sessions.set(id, { state, verifier, until: Date.now() + 600000 });
        cookie(id, 600);
        return redirect(
          "https://github.com/login/oauth/authorize?" +
            new URLSearchParams({
              client_id: CLIENT_ID,
              redirect_uri,
              state,
              code_challenge_method: "S256",
              code_challenge: createHash("sha256")
                .update(verifier)
                .digest("base64url"),
            }),
        );
      }
      if (path === "/callback") {
        if (
          !session?.state ||
          session.until < Date.now() ||
          session.state !== searchParams.get("state")
        )
          return send(403, "Повторите вход");
        sessions.delete(sid);
        const token = await fetch(
          "https://github.com/login/oauth/access_token",
          {
            method: "POST",
            headers: { Accept: "application/json" },
            body: new URLSearchParams({
              client_id: CLIENT_ID,
              client_secret: CLIENT_SECRET,
              redirect_uri,
              code: searchParams.get("code"),
              code_verifier: session.verifier,
            }),
          },
        ).then((r) => r.json());
        if (!token.access_token) return send(403, "Вход не выполнен");
        const user = await fetch("https://api.github.com/user", {
          headers: {
            Authorization: "Bearer " + token.access_token,
            "User-Agent": "Nex-Market",
          },
        }).then((r) => r.json());
        const uid = String(user.id),
          editable = editors.includes(uid);
        if (!editable && !viewers.includes(uid))
          return send(403, "Нет приглашения. Ваш GitHub ID — " + uid);
        const id = random();
        sessions.set(id, { editable, until: Date.now() + 28800000 });
        cookie(id, 28800);
        return redirect("/");
      }
      if (session?.editable === undefined || session.until < Date.now())
        return path === "/" ? redirect("/login") : send(401);
      if (path === "/api/data") {
        if (req.method === "GET")
          return send(
            200,
            JSON.stringify({
              ...current,
              personal,
              editable: session.editable,
            }),
            "application/json",
          );
        if (
          req.method !== "PUT" ||
          !session.editable ||
          req.headers.origin !== BASE_URL ||
          req.headers["content-type"] !== "application/json"
        )
          return send(403);
        let bytes = 0,
          chunks = [];
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 5000000) return send(413);
          chunks.push(chunk);
        }
        const { rev, data } = JSON.parse(Buffer.concat(chunks).toString());
        if (rev !== current.rev) return send(409);
        if (!valid(data)) return send(400);
        const next = { rev: rev + 1, data };
        writeFileSync(file + ".tmp", JSON.stringify(next), {
          mode: 0o600,
          flush: true,
        });
        renameSync(file + ".tmp", file);
        current = next;
        return send(200, JSON.stringify({ rev: next.rev }), "application/json");
      }
      const asset = path === "/" ? "index.html" : path.slice(1);
      if (!assets.includes(asset)) return send(404);
      return send(
        200,
        readFileSync("./public/" + asset),
        ({ js: "text/javascript", css: "text/css", html: "text/html" }[
          asset.split(".").pop()
        ] || "text/plain") + "; charset=utf-8",
      );
    } catch {
      send(500, "Ошибка запроса");
    }
  })
  .listen(PORT, process.env.BIND_HOST || "0.0.0.0");
