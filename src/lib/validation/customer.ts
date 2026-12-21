import { z } from "zod";

function hasControlCharacters(value: string) {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

const optionalText = (max: number) => z.string().trim().max(max).refine((value) => !hasControlCharacters(value), "Control characters are not allowed.").optional().or(z.literal(""));

export const customerInputSchema = z.object({
  name: z.string().trim().min(2, "Customer name must be at least 2 characters.").max(120).refine((value) => !hasControlCharacters(value), "Control characters are not allowed."),
  email: z.union([z.string().trim().toLowerCase().pipe(z.email()), z.literal("")]).optional(),
  company: optionalText(120),
  phone: optionalText(40),
});

export const customerUpdateSchema = customerInputSchema.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

export const customerSearchSchema = z.object({
  q: z.string().trim().max(100).default(""),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const customerPageSize = 20;
