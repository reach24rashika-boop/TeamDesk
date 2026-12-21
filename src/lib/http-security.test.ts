import { describe, expect, it } from "vitest";
import { hasTrustedOrigin, readBoundedJson } from "./http-security";

describe("request security helpers", () => {
  it("accepts only an explicit matching origin", () => {
    expect(hasTrustedOrigin(new Request("https://teamdesk.example/api", { headers: { origin: "https://teamdesk.example" } }), "https://teamdesk.example")).toBe(true);
    expect(hasTrustedOrigin(new Request("https://teamdesk.example/api", { headers: { origin: "https://attacker.example" } }), "https://teamdesk.example")).toBe(false);
    expect(hasTrustedOrigin(new Request("https://teamdesk.example/api"), "https://teamdesk.example")).toBe(false);
  });

  it("accepts bounded JSON and rejects other content types or malformed JSON", async () => {
    const accepted = await readBoundedJson(new Request("https://teamdesk.example/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Mina" }) }));
    const wrongType = await readBoundedJson(new Request("https://teamdesk.example/api", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" }));
    const malformed = await readBoundedJson(new Request("https://teamdesk.example/api", { method: "POST", headers: { "content-type": "application/json" }, body: "{" }));
    expect(accepted).toMatchObject({ ok: true, value: { name: "Mina" } });
    expect(wrongType).toMatchObject({ ok: false, status: 415 });
    expect(malformed).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects oversized bodies", async () => {
    const response = await readBoundedJson(new Request("https://teamdesk.example/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: "x".repeat(17_000) }) }));
    expect(response).toMatchObject({ ok: false, status: 413 });
  });
});
