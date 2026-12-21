import { describe, expect, it } from "vitest";
import { organizationCreateSchema, slugifyWorkspaceName } from "./organization";

describe("organizationCreateSchema", () => {
  it("trims the display name and normalizes a valid workspace URL", () => {
    expect(organizationCreateSchema.parse({ name: "  Northstar Support ", slug: "NorthStar-Help" })).toEqual({
      name: "Northstar Support",
      slug: "northstar-help",
    });
  });

  it("rejects workspace URLs with spaces or repeated separators", () => {
    expect(organizationCreateSchema.safeParse({ name: "Northstar", slug: "north star" }).success).toBe(false);
    expect(organizationCreateSchema.safeParse({ name: "Northstar", slug: "north--star" }).success).toBe(false);
  });

  it("creates normalized workspace URLs and handles non-Latin names", () => {
    expect(slugifyWorkspaceName("  Café Support Team  ")).toBe("cafe-support-team");
    expect(slugifyWorkspaceName("東京サポート")).toBe("");
  });
});
