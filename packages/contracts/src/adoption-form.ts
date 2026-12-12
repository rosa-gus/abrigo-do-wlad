import * as v1 from "./adoption-form-v1";
import * as v2 from "./adoption-form-v2";
import { numberAdoptionQuestions } from "./adoption-question-numbers";

// The public wizard uses the current version. The Worker also accepts earlier versions.
export * from "./adoption-form-v1";
export {
  ADOPTION_OPTIONS,
  ADOPTION_OPTION_DEFAULTS,
  ADOPTION_STEPS,
  adoptionFormSchema,
  fullFormSchema,
  isAdoptionQuestionApplicable,
  requiresOwnerPermission,
  requiresTrainingReason,
  step4Schema,
  step6Schema,
  step10Schema,
  stepSchemas,
  type FormData,
  type Step4Data,
  type Step6Data,
} from "./adoption-form-v2";

export const LEGACY_ADOPTION_FORM_VERSION = 1;
export const CURRENT_ADOPTION_FORM_VERSION = 2;

type Version1QuestionId = keyof typeof v1.adoptionFormSchema.shape | "preferencias";
type Version2QuestionId = keyof typeof v2.adoptionFormSchema.shape | "preferencias";

const questionParentsV1 = {
  porte: "preferencias",
  sexo: "preferencias",
  idade_animal: "preferencias",
  personalidade: "preferencias",
  atividade: "preferencias",
} as const satisfies Partial<Record<Version1QuestionId, Version1QuestionId>>;

const questionParentsV2 = {
  ...questionParentsV1,
  proprietario_permite: "tipo_moradia",
} as const satisfies Partial<Record<Version2QuestionId, Version2QuestionId>>;

export const ADOPTION_FORM_VERSIONS = {
  1: {
    options: v1.ADOPTION_OPTIONS,
    steps: v1.ADOPTION_STEPS,
    questionNumbers: numberAdoptionQuestions(v1.ADOPTION_STEPS, questionParentsV1),
    answersSchema: v1.adoptionFormSchema,
    submissionSchema: v1.fullFormSchema,
  },
  2: {
    options: v2.ADOPTION_OPTIONS,
    steps: v2.ADOPTION_STEPS,
    questionNumbers: numberAdoptionQuestions(v2.ADOPTION_STEPS, questionParentsV2),
    answersSchema: v2.adoptionFormSchema,
    submissionSchema: v2.fullFormSchema,
    isQuestionApplicable: v2.isAdoptionQuestionApplicable,
  },
} as const;

export type AdoptionFormVersion = keyof typeof ADOPTION_FORM_VERSIONS;

export function resolveAdoptionFormVersion(value: unknown): AdoptionFormVersion | undefined {
  if (value === undefined) return LEGACY_ADOPTION_FORM_VERSION;
  if (typeof value === "number" && Object.hasOwn(ADOPTION_FORM_VERSIONS, value)) {
    return value as AdoptionFormVersion;
  }
}
