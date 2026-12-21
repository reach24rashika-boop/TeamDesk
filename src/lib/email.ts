import { getServerEnv } from "@/lib/env";

type EmailMessage = { to: string; subject: string; text: string };

export async function sendEmail(message: EmailMessage) {
  const { RESEND_API_KEY, EMAIL_FROM } = getServerEnv();
  if (!RESEND_API_KEY || !EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") throw new Error("Email delivery is not configured.");
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Email provider rejected the message with status ${response.status}.`);
}
