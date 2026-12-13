export * from "./adoption-form-v1";

export const CURRENT_ADOPTION_FORM_VERSION = 1;
export type AdoptionFormVersion = typeof CURRENT_ADOPTION_FORM_VERSION;

export function resolveAdoptionFormVersion(value: unknown): AdoptionFormVersion | undefined {
  if (value === undefined || value === CURRENT_ADOPTION_FORM_VERSION) {
    return CURRENT_ADOPTION_FORM_VERSION;
  }
}
