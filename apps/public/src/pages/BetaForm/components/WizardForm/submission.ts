import {
  CURRENT_ADOPTION_FORM_VERSION,
  LEGACY_ADOPTION_FORM_VERSION,
} from "@abrigo/contracts/adoption-form";

interface AdoptionSubmissionPayload {
  message?: unknown;
  warning?: unknown;
  errors?: unknown;
  data?: {
    id?: unknown;
    notificationEmailSent?: unknown;
  };
}

export class AdoptionValidationError extends Error {
  readonly fieldErrors: Record<string, string>;
  readonly formError?: string;

  constructor(fieldErrors: Record<string, string>, formError?: string) {
    super(formError ?? "O servidor não aceitou algumas respostas. Revise o formulário e tente novamente.");
    this.fieldErrors = fieldErrors;
    this.formError = formError;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readErrorMessage(messages: unknown): string | undefined {
  return Array.isArray(messages)
    ? messages.find((message): message is string => typeof message === "string" && Boolean(message.trim()))
    : undefined;
}

export const ADOPTION_IDEMPOTENCY_STORAGE_KEY =
  "adoptionSubmissionIdempotencyKey";

export interface AdoptionAttempt {
  idempotencyKey: string;
  formVersion: number;
}

export function readAdoptionAttempt(storage?: Storage): AdoptionAttempt | null {
  try {
    const saved = (storage ?? window.sessionStorage).getItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY)?.trim();
    if (!saved) return null;
    if (!saved.startsWith("{")) {
      return { idempotencyKey: saved, formVersion: LEGACY_ADOPTION_FORM_VERSION };
    }

    const attempt: unknown = JSON.parse(saved);
    if (attempt && typeof attempt === "object" &&
      "idempotencyKey" in attempt && typeof attempt.idempotencyKey === "string" && attempt.idempotencyKey &&
      "formVersion" in attempt && typeof attempt.formVersion === "number" && Number.isSafeInteger(attempt.formVersion)
    ) {
      return { idempotencyKey: attempt.idempotencyKey, formVersion: attempt.formVersion };
    }
  } catch {
    // Storage may be disabled or the saved attempt may be unreadable.
  }
  return null;
}

export function getOrCreateAdoptionAttempt(storage?: Storage): AdoptionAttempt {
  const attempt = readAdoptionAttempt(storage) ?? {
    idempotencyKey: crypto.randomUUID(),
    formVersion: CURRENT_ADOPTION_FORM_VERSION,
  };

  try {
    (storage ?? window.sessionStorage).setItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY, JSON.stringify(attempt));
  } catch {
    // The in-memory attempt still protects retries in this tab.
  }

  return attempt;
}

export function clearIdempotencyKey(storage?: Storage): void {
  try {
    (storage ?? window.sessionStorage).removeItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY);
  } catch {
    // Nothing to clear when sessionStorage is unavailable.
  }
}

export interface AdoptionSubmissionResult {
  applicationId: string;
  warning?: string;
}

async function readPayload(
  response: Response,
): Promise<AdoptionSubmissionPayload> {
  try {
    const payload: unknown = await response.json();
    return isObject(payload) ? payload : {};
  } catch {
    return {};
  }
}

export async function sendAdoptionApplication(
  payload: Record<string, unknown>,
  attempt: AdoptionAttempt,
): Promise<AdoptionSubmissionResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch("/api/adoption/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.idempotencyKey },
      body: JSON.stringify({ ...payload, formVersion: attempt.formVersion }),
      signal: controller.signal,
    });
    return await getAdoptionApplicationId(response);
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("O servidor demorou para confirmar o envio. Suas respostas continuam nesta aba. Tente enviar novamente para confirmar sua candidatura.");
    }
    if (error instanceof TypeError) {
      throw new Error("Não conseguimos conectar ao servidor. Verifique sua conexão e tente novamente.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAdoptionApplicationId(
  response: Response,
): Promise<AdoptionSubmissionResult> {
  const payload = await readPayload(response);

  if (!response.ok) {
    if (response.status === 400 && isObject(payload.errors) && Array.isArray(payload.errors.errors)) {
      const properties = isObject(payload.errors.properties) ? payload.errors.properties : {};
      const fieldErrors = Object.fromEntries(
        Object.entries(properties).flatMap(([field, issue]): [string, string][] => {
          const message = isObject(issue) ? readErrorMessage(issue.errors) : undefined;
          return message ? [[field, message]] : [];
        }),
      );
      throw new AdoptionValidationError(
        fieldErrors,
        readErrorMessage(payload.errors.errors),
      );
    }

    throw new Error(
      typeof payload.message === "string" && payload.message.trim()
        ? payload.message
        : "Erro ao enviar formulário. Tente novamente.",
    );
  }

  const applicationId = payload.data?.id;
  if (typeof applicationId !== "string" || !applicationId.trim()) {
    throw new Error("A API não retornou o ID da candidatura.");
  }

  const warning =
    typeof payload.warning === "string" && payload.warning.trim()
      ? payload.warning
      : undefined;

  return {
    applicationId,
    ...(warning ? { warning } : {}),
  };
}
