import { z } from "zod";

export const ticketStatuses = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"] as const;
export const ticketPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export const ticketStatusSchema = z.enum(ticketStatuses);
export const ticketPrioritySchema = z.enum(ticketPriorities);
const noNullBytes = (value: string) => !value.includes("\u0000");

export const ticketCreateSchema = z.object({
  customerId: z.string().min(1).max(128),
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(180).refine(noNullBytes, "Title contains an unsupported character."),
  description: z.string().trim().min(1, "Description is required.").max(5000).refine(noNullBytes, "Description contains an unsupported character."),
  priority: ticketPrioritySchema.default("NORMAL"),
  assigneeId: z.string().min(1).max(128).nullable().optional(),
});

export const ticketUpdateSchema = z.object({
  version: z.number().int().min(1).max(2_147_483_647),
  title: z.string().trim().min(3).max(180).refine(noNullBytes, "Title contains an unsupported character.").optional(),
  description: z.string().trim().min(1).max(5000).refine(noNullBytes, "Description contains an unsupported character.").optional(),
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  assigneeId: z.string().min(1).max(128).nullable().optional(),
}).refine(({ version: _version, ...changes }) => Object.keys(changes).length > 0, "Provide at least one ticket field to update.");

export const ticketCommentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty.").max(5000).refine(noNullBytes, "Comment contains an unsupported character."),
});

export const ticketSearchSchema = z.object({
  q: z.string().trim().max(100).default(""),
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const ticketPageSize = 20;

const transitions: Record<(typeof ticketStatuses)[number], readonly (typeof ticketStatuses)[number][]> = {
  OPEN: ["IN_PROGRESS", "WAITING", "RESOLVED"],
  IN_PROGRESS: ["OPEN", "WAITING", "RESOLVED"],
  WAITING: ["OPEN", "IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"],
};

export function canTransitionTicket(from: (typeof ticketStatuses)[number], to: (typeof ticketStatuses)[number]) {
  return from === to || transitions[from].includes(to);
}
