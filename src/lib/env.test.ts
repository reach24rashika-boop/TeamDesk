import { afterEach, describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";

const original = {
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  NODE_ENV: process.env.NODE_ENV,
  DEMO_MODE: process.env.DEMO_MODE,
};

afterEach(() => {
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("server environment validation", () => {
  it("accepts PostgreSQL URL, public base URL, and a 32-character secret", () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/teamdesk";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "a-secure-local-placeholder-secret-long-enough";
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    expect(getServerEnv().DATABASE_URL).toContain("postgresql://");
  });

  it("rejects a weak authentication secret", () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/teamdesk";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "too-short";
    expect(() => getServerEnv()).toThrow(/at least 32 characters/);
  });

  it("requires both email settings together and requires them in production outside demo mode", () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/teamdesk";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "a-secure-local-placeholder-secret-long-enough";
    process.env.RESEND_API_KEY = "test-key";
    delete process.env.EMAIL_FROM;
    expect(() => getServerEnv()).toThrow(/Set both RESEND_API_KEY and EMAIL_FROM/);
    delete process.env.RESEND_API_KEY;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    expect(() => getServerEnv()).toThrow(/Production requires RESEND_API_KEY/);
    process.env.DEMO_MODE = "true";
    expect(getServerEnv().DEMO_MODE).toBe("true");
  });
});
