import {
  ADOPTION_FORM_VERSIONS,
  ADOPTION_STEPS,
  CURRENT_ADOPTION_FORM_VERSION,
  LEGACY_ADOPTION_FORM_VERSION,
  adoptionFormSchema,
  resolveAdoptionFormVersion,
} from "@abrigo/contracts/adoption-form";

type StepId = (typeof ADOPTION_STEPS)[number]["id"];
export type AnswerField = keyof typeof adoptionFormSchema.shape;
export type DraftAnswers = Partial<Record<AnswerField, string | number>>;

export const WIZARD_STORAGE_KEYS = {
  draft: "wizardDraft",
  formData: "wizardFormData",
  highestStep: "wizardHighestStep",
  showWarning: "wizardShowWarning",
  dialogShown: "wizardDialogShown",
} as const;

type SavedDraft = {
  formVersion: number;
  answers: DraftAnswers;
  highestStepId: string;
};

function readAnswers(value: unknown): DraftAnswers {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
    Object.values(value).some((answer) => typeof answer !== "string" && typeof answer !== "number")
  ) {
    throw new Error("Invalid saved adoption answers");
  }
  return value as DraftAnswers;
}

function readDraft(storage: Storage): SavedDraft {
  const saved = storage.getItem(WIZARD_STORAGE_KEYS.draft);
  if (saved !== null) {
    const draft: unknown = JSON.parse(saved);
    if (draft && typeof draft === "object" &&
      "formVersion" in draft && typeof draft.formVersion === "number" && Number.isSafeInteger(draft.formVersion) &&
      "highestStepId" in draft && typeof draft.highestStepId === "string" && "answers" in draft
    ) {
      return { formVersion: draft.formVersion, highestStepId: draft.highestStepId, answers: readAnswers(draft.answers) };
    }
    throw new Error("Invalid saved adoption draft");
  }

  const answers = storage.getItem(WIZARD_STORAGE_KEYS.formData);
  const legacySteps = ADOPTION_FORM_VERSIONS[LEGACY_ADOPTION_FORM_VERSION].steps;
  const legacyIndex = Number(storage.getItem(WIZARD_STORAGE_KEYS.highestStep) ?? 0);
  return {
    formVersion: LEGACY_ADOPTION_FORM_VERSION,
    answers: answers === null ? {} : readAnswers(JSON.parse(answers)),
    highestStepId: legacySteps[legacyIndex]?.id ?? legacySteps[0].id,
  };
}

export function restoreWizardDraft(storage: Storage, pendingVersion: number | undefined) {
  const draft = readDraft(storage);
  const retryVersion = pendingVersion === undefined ? undefined : resolveAdoptionFormVersion(pendingVersion);
  const retryShape = retryVersion === undefined ? {} : ADOPTION_FORM_VERSIONS[retryVersion].answersSchema.shape;

  // Preserve answers needed by the original schema while a submission is unconfirmed.
  const formData: DraftAnswers = Object.fromEntries(Object.entries(draft.answers).filter(([field]) =>
    Object.hasOwn(adoptionFormSchema.shape, field) || Object.hasOwn(retryShape, field),
  ));
  const savedIndex = ADOPTION_STEPS.findIndex(({ id }) => id === draft.highestStepId);
  const highestStep = savedIndex >= 0
    ? savedIndex
    : draft.formVersion === CURRENT_ADOPTION_FORM_VERSION ? 0 : ADOPTION_STEPS.length - 1;
  const firstInvalid = ADOPTION_STEPS.slice(0, highestStep)
    .findIndex(({ schema }) => !schema.safeParse(formData).success);

  return {
    formData,
    highestStep: firstInvalid === -1 ? highestStep : firstInvalid,
  };
}

export function persistWizardDraft(storage: Storage, answers: DraftAnswers, highestStepId: StepId) {
  const draft: SavedDraft = { formVersion: CURRENT_ADOPTION_FORM_VERSION, answers, highestStepId };
  storage.setItem(WIZARD_STORAGE_KEYS.draft, JSON.stringify(draft));
  storage.removeItem(WIZARD_STORAGE_KEYS.formData);
  storage.removeItem(WIZARD_STORAGE_KEYS.highestStep);
}
