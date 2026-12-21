import { describe, expect, it } from "vitest";
import { canAssignTicket, canCommentOnTicket, canCreateTicket, canResolveTicket, canUpdateTicket } from "./ticket-permissions";

describe("ticket role permissions", () => {
  it("allows owner, admin, and agent to manage tickets", () => {
    for (const role of ["owner", "admin", "agent"]) {
      expect(canCreateTicket(role)).toBe(true);
      expect(canUpdateTicket(role)).toBe(true);
      expect(canAssignTicket(role)).toBe(true);
      expect(canResolveTicket(role)).toBe(true);
      expect(canCommentOnTicket(role)).toBe(true);
    }
  });

  it("keeps viewers read-only", () => {
    for (const check of [canCreateTicket, canUpdateTicket, canAssignTicket, canResolveTicket, canCommentOnTicket]) expect(check("viewer")).toBe(false);
  });
});
