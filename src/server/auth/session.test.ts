import test from "node:test";
import assert from "node:assert/strict";
import { NextResponse } from "next/server";
import {
  clearSessionCookies,
  getCookieOptions,
  isHttpsRequest,
  setSessionCookies,
} from "@/server/auth/session";

test("isHttpsRequest detects x-forwarded-proto https behind Cloud Run proxy", () => {
  const req = new Request("http://0.0.0.0:3000/api/auth/demo", {
    headers: { "x-forwarded-proto": "https" },
  });
  assert.equal(isHttpsRequest(req), true);
  const opts = getCookieOptions(req, { maxAge: 900 });
  assert.equal(opts.sameSite, "none");
  assert.equal(opts.secure, true);
  assert.equal(opts.partitioned, true);
});

test("isHttpsRequest uses lax/non-secure cookies on plain local HTTP", () => {
  const req = new Request("http://localhost:3000/api/auth/demo");
  assert.equal(isHttpsRequest(req), false);
  const opts = getCookieOptions(req, { maxAge: 900 });
  assert.equal(opts.sameSite, "lax");
  assert.equal(opts.secure, false);
  assert.equal("partitioned" in opts, false);
});

test("setSessionCookies and clearSessionCookies preserve SameSite=None; Secure; Partitioned on HTTPS", () => {
  const req = new Request("http://0.0.0.0:3000/api/auth/demo", {
    headers: { "x-forwarded-proto": "https" },
  });

  const loginRes = NextResponse.json({ ok: true });
  setSessionCookies(loginRes, "acc.jwt", "ref.tok", req);
  const loginSetCookies = loginRes.headers.getSetCookie().join("\n");
  assert.match(loginSetCookies, /token=acc\.jwt/);
  assert.match(loginSetCookies, /SameSite=none/i);
  assert.match(loginSetCookies, /Secure/);
  assert.match(loginSetCookies, /Partitioned/);

  const logoutRes = NextResponse.json({ ok: true });
  clearSessionCookies(logoutRes, req);
  const logoutSetCookies = logoutRes.headers.getSetCookie().join("\n");
  assert.match(logoutSetCookies, /cs_logged_out=1/);
  assert.match(logoutSetCookies, /Partitioned/);
});
