import { z } from "zod";

export const organizationCreateSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters.").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Workspace URL must be at least 3 characters.")
    .max(48, "Workspace URL must be 48 characters or fewer.")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens.")
    .refine((value) => !value.startsWith("-") && !value.endsWith("-")),
});

export type OrganizationCreateInput = z.infer<typeof organizationCreateSchema>;

export function slugifyWorkspaceName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}
