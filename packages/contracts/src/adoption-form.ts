import {
  ADOPTION_OPTIONS,
  ADOPTION_STEPS,
  adoptionFormSchema,
  fullFormSchema,
} from "./adoption-form-v1";

// The public wizard uses the current version. The Worker also accepts earlier versions.
export * from "./adoption-form-v1";

export const LEGACY_ADOPTION_FORM_VERSION = 1;
export const CURRENT_ADOPTION_FORM_VERSION = 1;

export const ADOPTION_FORM_VERSIONS = {
  1: {
    options: ADOPTION_OPTIONS,
    steps: ADOPTION_STEPS,
    answersSchema: adoptionFormSchema,
    submissionSchema: fullFormSchema,
  },
} as const;

export type AdoptionFormVersion = keyof typeof ADOPTION_FORM_VERSIONS;

export function resolveAdoptionFormVersion(value: unknown): AdoptionFormVersion | undefined {
  if (value === undefined) return LEGACY_ADOPTION_FORM_VERSION;
  if (typeof value === "number" && Object.hasOwn(ADOPTION_FORM_VERSIONS, value)) {
    return value as AdoptionFormVersion;
  }
}
