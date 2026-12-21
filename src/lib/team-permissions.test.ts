import { describe, expect, it } from "vitest";
import { canManageTeam, canRemoveMember } from "./team-permissions";

describe("team management permissions", () => {
  it("allows only owners and admins to manage the team", () => {
    expect(canManageTeam("owner")).toBe(true);
    expect(canManageTeam("admin")).toBe(true);
    expect(canManageTeam("agent")).toBe(false);
    expect(canManageTeam("viewer")).toBe(false);
  });

  it("blocks self removal and owner removal by any role", () => {
    expect(canRemoveMember("admin-1", "agent-1", "admin", "agent")).toBe(true);
    expect(canRemoveMember("admin-1", "admin-1", "admin", "admin")).toBe(false);
    expect(canRemoveMember("admin-1", "owner-1", "admin", "owner")).toBe(false);
    expect(canRemoveMember("agent-1", "agent-2", "agent", "agent")).toBe(false);
  });
});
