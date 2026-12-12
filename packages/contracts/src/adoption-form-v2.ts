import { z } from "zod";
import * as v1 from "./adoption-form-v1";

export const ADOPTION_OPTIONS = {
  ...v1.ADOPTION_OPTIONS,
  proprietario_permite: v1.ADOPTION_OPTIONS.proprietario_permite.filter(({ value }) => value !== "Nao aplica"),
  motivo_nao_adestrar: v1.ADOPTION_OPTIONS.motivo_nao_adestrar.filter(({ value }) => value !== "Nao se aplica"),
} as const;

export const ADOPTION_OPTION_DEFAULTS = { sexo: v1.ADOPTION_OPTION_DEFAULTS.sexo } as const;

export function requiresOwnerPermission(tipoMoradia: unknown): boolean {
  return typeof tipoMoradia === "string" && tipoMoradia.trim() === "Alugada";
}

export function requiresTrainingReason(adestrador: unknown): boolean {
  return typeof adestrador === "string" && adestrador.trim() === "Não";
}

export function isAdoptionQuestionApplicable(
  field: string,
  answers?: { tipo_moradia?: unknown; adestrador?: unknown },
): boolean {
  if (field === "proprietario_permite") return requiresOwnerPermission(answers?.tipo_moradia);
  if (field === "motivo_nao_adestrar") return requiresTrainingReason(answers?.adestrador);
  return true;
}

interface HousingAnswers {
  tipo_moradia: string;
  proprietario_permite?: string;
}

interface TrainingAnswers {
  adestrador: string;
  motivo_nao_adestrar?: string;
}

function checkOwnerPermission(answers: HousingAnswers, context: z.RefinementCtx) {
  if (requiresOwnerPermission(answers.tipo_moradia) &&
    !ADOPTION_OPTIONS.proprietario_permite.some(({ value }) => value === answers.proprietario_permite)) {
    context.addIssue({
      code: "custom",
      path: ["proprietario_permite"],
      message: "Informe se o proprietário permite animais.",
    });
  }
}

function checkTrainingReason(answers: TrainingAnswers, context: z.RefinementCtx) {
  if (requiresTrainingReason(answers.adestrador) &&
    !ADOPTION_OPTIONS.motivo_nao_adestrar.some(({ value }) => value === answers.motivo_nao_adestrar)) {
    context.addIssue({
      code: "custom",
      path: ["motivo_nao_adestrar"],
      message: "Informe por que não contrataria um adestrador.",
    });
  }
}

function withoutInapplicableOwnerPermission<T extends HousingAnswers>(answers: T): T {
  if (requiresOwnerPermission(answers.tipo_moradia)) return answers;
  const result = { ...answers };
  delete result.proprietario_permite;
  return result;
}

function withoutInapplicableTrainingReason<T extends TrainingAnswers>(answers: T): T {
  if (requiresTrainingReason(answers.adestrador)) return answers;
  const result = { ...answers };
  delete result.motivo_nao_adestrar;
  return result;
}

const ownerPermissionField = z.string().trim().optional();
const trainingReasonField = z.string().trim().optional();

export const step4Schema = v1.step4Schema
  .extend({ proprietario_permite: ownerPermissionField })
  .superRefine(checkOwnerPermission)
  .overwrite(withoutInapplicableOwnerPermission);

export const step6Schema = v1.step6Schema
  .extend({ motivo_nao_adestrar: trainingReasonField })
  .superRefine(checkTrainingReason)
  .overwrite(withoutInapplicableTrainingReason);

export const step10Schema = v1.step10Schema
  .omit({ termo_nao_repassar: true })
  .extend({ termo_nao_repassar: v1.step10Schema.shape.termo_nao_repassar });

// Build the final schema with the same conditions as the steps. Combining their
// shapes alone would drop the cross-field checks and answer cleanup.
export const adoptionFormSchema = v1.adoptionFormSchema
  .extend({ proprietario_permite: ownerPermissionField, motivo_nao_adestrar: trainingReasonField })
  .superRefine(checkOwnerPermission)
  .superRefine(checkTrainingReason)
  .overwrite(withoutInapplicableOwnerPermission)
  .overwrite(withoutInapplicableTrainingReason);

export const fullFormSchema = adoptionFormSchema.safeExtend({
  captchaToken: v1.fullFormSchema.shape.captchaToken,
});

export const ADOPTION_STEPS = v1.ADOPTION_STEPS.map((step) => {
  if (step.id === "moradia") return { ...step, schema: step4Schema };
  if (step.id === "responsabilidades") return { ...step, schema: step6Schema };
  if (step.id === "finalizacao") return { ...step, schema: step10Schema };
  return step;
});

export const stepSchemas = ADOPTION_STEPS.map(({ schema }) => schema);
export type FormData = z.infer<typeof fullFormSchema>;
export type Step4Data = z.infer<typeof step4Schema>;
export type Step6Data = z.infer<typeof step6Schema>;
