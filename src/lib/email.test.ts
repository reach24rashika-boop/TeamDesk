import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "@/lib/email";

const original = {
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  NODE_ENV: process.env.NODE_ENV,
};

afterEach(() => {
  vi.unstubAllGlobals();
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function validEnv() {
  process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/teamdesk";
  process.env.BETTER_AUTH_SECRET = "a-secure-local-placeholder-secret-long-enough";
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
  (process.env as Record<string, string | undefined>).NODE_ENV = "test";
}

describe("email delivery", () => {
  it("does not make a network request when local email is not configured", async () => {
    validEnv();
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendEmail({ to: "invitee@example.test", subject: "Invitation", text: "Join" })).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends through Resend without exposing provider response details", async () => {
    validEnv();
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "TeamDesk <teamdesk@example.test>";
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendEmail({ to: "invitee@example.test", subject: "Invitation", text: "Join" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.cache).toBe("no-store");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test_secret");
    expect(JSON.parse(String(init.body))).toMatchObject({ from: "TeamDesk <teamdesk@example.test>", to: ["invitee@example.test"], subject: "Invitation" });
  });

  it("returns only a safe status when the email provider rejects delivery", async () => {
    validEnv();
    process.env.RESEND_API_KEY = "re_test_secret";
    process.env.EMAIL_FROM = "TeamDesk <teamdesk@example.test>";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private provider detail", { status: 403 })));

    await expect(sendEmail({ to: "invitee@example.test", subject: "Invitation", text: "Join" })).rejects.toThrow("status 403");
  });
});
