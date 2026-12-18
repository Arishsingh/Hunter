/**
 * End to end, over real HTTP against the production build:
 * landing page → login page → Google → back to Hunter → dashboard → sign out.
 */
import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { base, CLIENT_ID, cookieValue, get, googleUrl, signIn } from "./sign-in";

/** The ?err= message on the login page a response redirects to. */
const loginError = (res: Response) => new URL(res.headers.get("location")!).searchParams.get("err");

describe("buttons on the website", () => {
  it("Start hunting and Sign in go to the login page", async () => {
    const html = await (await get("/")).text();
    const toLogin = html.match(/href="\/login"/g) ?? [];
    expect(toLogin.length).toBeGreaterThanOrEqual(5);
    expect(html).not.toContain('href="#start"');
  });
});

describe("login page", () => {
  it("shows Continue with Google", async () => {
    const res = await get("/login");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Welcome back");
    expect(html).toContain("Continue with Google");
    expect(html).toContain('href="/auth/google"');
  });

  it("doesn't play the website intro", async () => {
    const html = await (await get("/login")).text();
    expect(html).not.toContain("Skip intro");
  });
});

describe("the dashboard is protected", () => {
  it("sends signed-out visitors to the login page", async () => {
    const res = await get("/dashboard");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/login?next=%2Fdashboard");
  });

  it("doesn't accept a made-up session", async () => {
    const res = await get("/dashboard", `sid=${"f".repeat(64)}`);
    const html = await res.text();
    expect(html).not.toContain("Main menu");
    expect(html).toContain("/login?next=/dashboard");
  });
});

describe("sign in with Google", () => {
  it("sends the browser to Google with PKCE", async () => {
    const res = await get("/auth/google");
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get("location")!);
    expect(to.origin + to.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(to.searchParams.get("client_id")).toBe(CLIENT_ID);
    expect(to.searchParams.get("redirect_uri")).toBe(`${base}/auth/google/callback`);
    expect(to.searchParams.get("code_challenge_method")).toBe("S256");
    const c = cookieValue(res, "g_oauth")!;
    expect(c.line).toMatch(/HttpOnly/);
    expect(c.line).toMatch(/SameSite=Lax/);
    expect(c.line).toMatch(/Path=\/auth\/google/);
  });

  it("signs in, opens the dashboard and signs out", async () => {
    const { back, code, challenge } = await signIn({ sub: "e2e-sub-1", email: "asha@example.com", name: "Asha Rao" });

    // back on Hunter: session cookie set, state cookie cleared, hop to the dashboard
    expect(back.status).toBe(200);
    expect(await back.text()).toContain('url=/dashboard"');
    const sid = cookieValue(back, "sid")!;
    expect(sid.value).toMatch(/^[a-f0-9]{64}$/);
    expect(sid.line).toMatch(/HttpOnly/);
    expect(sid.line).toMatch(/SameSite=Strict/);
    expect(cookieValue(back, "g_oauth")!.line).toMatch(/Max-Age=0/);

    // Hunter proved it started the sign-in (PKCE)
    const seen = (await (await fetch(`${googleUrl}/seen`)).json()) as Record<string, string>[];
    const sent = seen.find((s) => s.code === code)!;
    expect(crypto.createHash("sha256").update(sent.code_verifier).digest("base64url")).toBe(challenge);
    expect(sent.client_secret).toBe("e2e-secret");

    // the dashboard opens with their name
    const dash = await get("/dashboard", `sid=${sid.value}`);
    expect(dash.status).toBe(200);
    const html = await dash.text();
    expect(html).toContain("Main menu");
    expect(html).toContain("Schedule");
    expect(html).toContain("Asha Rao");
    expect(html).toContain('aria-label="Your account"');

    // signing out from another site is refused
    const forged = await get("/auth/logout", `sid=${sid.value}`, { method: "POST", headers: { origin: "https://evil.example" } });
    expect(forged.status).toBe(403);
    expect(await (await get("/dashboard", `sid=${sid.value}`)).text()).toContain("Asha Rao");

    // sign out
    const out = await get("/auth/logout", `sid=${sid.value}`, { method: "POST", headers: { origin: base } });
    expect(out.status).toBe(303);
    expect(out.headers.get("location")).toBe(`${base}/login`);
    expect(cookieValue(out, "sid")!.line).toMatch(/Max-Age=0/);

    // the old session no longer opens the dashboard
    const after = await (await get("/dashboard", `sid=${sid.value}`)).text();
    expect(after).not.toContain("Asha Rao");
  });

  it("can't be replayed", async () => {
    const { state, oauth, code } = await signIn({ sub: "e2e-sub-2", email: "ben@example.com", name: "Ben" });
    // same reply again, but the state cookie was cleared after the first use
    const again = await get(`/auth/google/callback?code=${code}&state=${state}`);
    expect(again.status).toBe(303);
    expect(again.headers.get("location")).toContain("/login?err=");
    expect(cookieValue(again, "sid")).toBeNull();
    // and with a stale copy of the cookie but a forged state
    const forged = await get(`/auth/google/callback?code=${code}&state=forged`, `g_oauth=${oauth.value}`);
    expect(loginError(forged)).toContain("expired or came from somewhere else");
  });

  it("shows Google's refusal on the login page", async () => {
    const start = await get("/auth/google");
    const state = new URL(start.headers.get("location")!).searchParams.get("state")!;
    const oauth = cookieValue(start, "g_oauth")!;
    const res = await get(`/auth/google/callback?code=never-queued&state=${state}`, `g_oauth=${oauth.value}`);
    expect(res.status).toBe(303);
    const loginUrl = res.headers.get("location")!;
    expect(loginError(res)).toBe("Google did not accept the sign-in: Unknown code");

    const page = await (await get(new URL(loginUrl).pathname + new URL(loginUrl).search)).text();
    expect(page).toContain("Google did not accept the sign-in");
  });

  it("returns to a page on this site only", async () => {
    const { back } = await signIn({ sub: "e2e-sub-3", email: "cy@example.com", name: "Cy" }, "https://evil.example/");
    expect(await back.text()).toContain('url=/dashboard"');
  });

  it("refuses when the person cancels at Google", async () => {
    const start = await get("/auth/google");
    const state = new URL(start.headers.get("location")!).searchParams.get("state")!;
    const oauth = cookieValue(start, "g_oauth")!;
    const res = await get(`/auth/google/callback?error=access_denied&state=${state}`, `g_oauth=${oauth.value}`);
    expect(loginError(res)).toBe("Google sign-in was cancelled (access_denied)");
  });
});
