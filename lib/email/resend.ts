import "server-only";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; unconfigured?: boolean; error: string };

const DEFAULT_FROM = "Athleza <notifications@athleza.com>";
const VALID_FROM_PATTERN =
  /^(?:[^<>@\r\n]{1,100}\s+<[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}>|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/;

export function resolveSafeFromAddress(raw: string | undefined): string {
  const cleaned = raw?.trim().replace(/^["'`]+|["'`]+$/g, "").trim() ?? "";
  if (cleaned && VALID_FROM_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_FROM;
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      unconfigured: true,
      error: "provider_unconfigured",
    };
  }

  const from = resolveSafeFromAddress(process.env.EMAIL_FROM);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      id?: string;
      message?: string;
      name?: string;
    } | null;

    if (!response.ok) {
      return {
        ok: false,
        error: data?.message || data?.name || `HTTP ${response.status}`,
      };
    }

    return { ok: true, id: data?.id ?? "sent" };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "network_error",
    };
  }
}
