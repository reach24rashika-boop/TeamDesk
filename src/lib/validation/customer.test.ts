import { describe, expect, it } from "vitest";
import { customerInputSchema, customerSearchSchema, customerUpdateSchema } from "./customer";

describe("customer validation", () => {
  it("accepts valid details and trims optional values", () => {
    expect(customerInputSchema.parse({ name: "  Mina Patel ", email: " Mina@Example.Test ", company: " Northstar " })).toMatchObject({ name: "Mina Patel", email: "mina@example.test", company: "Northstar" });
  });

  it("rejects invalid email, short names, and empty updates", () => {
    expect(customerInputSchema.safeParse({ name: "M", email: "wrong" }).success).toBe(false);
    expect(customerUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("rejects control characters before they reach PostgreSQL", () => {
    expect(customerInputSchema.safeParse({ name: "Mina\u0000Patel" }).success).toBe(false);
    expect(customerInputSchema.safeParse({ name: "Mina Patel", company: "Northstar\nLabs" }).success).toBe(false);
  });

  it("bounds customer search pagination", () => {
    expect(customerSearchSchema.safeParse({ q: "x", page: "0" }).success).toBe(false);
    expect(customerSearchSchema.parse({ page: "2" })).toEqual({ q: "", page: 2 });
  });
});
