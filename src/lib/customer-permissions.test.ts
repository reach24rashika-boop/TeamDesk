import { describe, expect, it } from "vitest";
import { canArchiveCustomer, canCreateCustomer } from "./customer-permissions";

describe("customer role permissions", () => {
  it("allows owner, admin, and agent to create and update customers", () => {
    for (const role of ["owner", "admin", "agent"]) expect(canCreateCustomer(role)).toBe(true);
    expect(canCreateCustomer("viewer")).toBe(false);
  });

  it("restricts archive to owner and admin", () => {
    expect(canArchiveCustomer("owner")).toBe(true);
    expect(canArchiveCustomer("admin")).toBe(true);
    expect(canArchiveCustomer("agent")).toBe(false);
    expect(canArchiveCustomer("viewer")).toBe(false);
  });
});
