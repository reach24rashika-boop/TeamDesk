import { describe, expect, it } from "vitest";
import { canTransitionTicket, ticketCommentSchema, ticketCreateSchema, ticketUpdateSchema } from "./ticket";

describe("ticket validation and transitions", () => {
  it("validates ticket creation and rejects missing required content", () => {
    expect(ticketCreateSchema.parse({ customerId: "cust-1", title: "Cannot access account", description: "The customer cannot sign in." }).priority).toBe("NORMAL");
    expect(ticketCreateSchema.safeParse({ customerId: "cust-1", title: "No", description: "" }).success).toBe(false);
  });

  it("requires an update field and a positive concurrency version", () => {
    expect(ticketUpdateSchema.safeParse({ version: 1 }).success).toBe(false);
    expect(ticketUpdateSchema.safeParse({ version: 0, status: "OPEN" }).success).toBe(false);
  });

  it("allows documented resolve/reopen/close transitions and rejects invalid transitions", () => {
    expect(canTransitionTicket("OPEN", "RESOLVED")).toBe(true);
    expect(canTransitionTicket("RESOLVED", "OPEN")).toBe(true);
    expect(canTransitionTicket("RESOLVED", "CLOSED")).toBe(true);
    expect(canTransitionTicket("CLOSED", "IN_PROGRESS")).toBe(false);
  });

  it("accepts bounded plain-text comments and rejects empty or null-byte content", () => {
    expect(ticketCommentSchema.safeParse({ body: "Please retry the request." }).success).toBe(true);
    expect(ticketCommentSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(ticketCommentSchema.safeParse({ body: "bad\u0000comment" }).success).toBe(false);
  });

  it("rejects null bytes in ticket titles and descriptions", () => {
    expect(ticketCreateSchema.safeParse({ customerId: "cust-1", title: "Bad\u0000title", description: "Details" }).success).toBe(false);
    expect(ticketCreateSchema.safeParse({ customerId: "cust-1", title: "Valid title", description: "Bad\u0000description" }).success).toBe(false);
  });
});
