import { z } from "zod";

const optionalEmailSetting = z.string().trim().min(1).optional().or(z.literal(""));

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().refine((value) => value.startsWith("postgresql://") || value.startsWith("postgres://"), {
    message: "DATABASE_URL must be a PostgreSQL connection URL.",
  }),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must contain at least 32 characters."),
  BETTER_AUTH_URL: z.string().url(),
  DEMO_MODE: z.enum(["true", "false"]).optional().default("false"),
  RESEND_API_KEY: optionalEmailSetting,
  EMAIL_FROM: optionalEmailSetting,
}).refine((value) => Boolean(value.RESEND_API_KEY) === Boolean(value.EMAIL_FROM), {
  message: "Set both RESEND_API_KEY and EMAIL_FROM, or leave both empty.",
  path: ["EMAIL_FROM"],
}).refine((value) => process.env.NODE_ENV !== "production" || value.DEMO_MODE === "true" || Boolean(value.RESEND_API_KEY && value.EMAIL_FROM), {
  message: "Production requires RESEND_API_KEY and EMAIL_FROM for verification and invitation email.",
  path: ["RESEND_API_KEY"],
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    DEMO_MODE: process.env.DEMO_MODE,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  });
}
