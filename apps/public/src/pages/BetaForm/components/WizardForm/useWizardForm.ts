import * as React from "react";
import { z } from "zod";
import { ADOPTION_FORM_VERSIONS, ADOPTION_STEPS, CURRENT_ADOPTION_FORM_VERSION, adoptionFormSchema, isAdoptionQuestionApplicable, type AdoptionFormVersion } from "@abrigo/contracts/adoption-form";
import { useNavigate, useParams } from "react-router";

import { ADOPTION_IDEMPOTENCY_STORAGE_KEY } from "./submission";
import {
  persistWizardDraft,
  restoreWizardDraft,
  WIZARD_STORAGE_KEYS,
  type AnswerField,
  type DraftAnswers,
} from "./wizardStorage";

export interface FieldError {
  [key: string]: string;
}

export interface WizardStepProps {
  formData: DraftAnswers;
  errors: FieldError;
  updateField: (field: AnswerField, value: string | number) => void;
}

export const WIZARD_STORAGE_ERROR = "Não foi possível recuperar ou salvar o preenchimento neste navegador. As respostas que aparecem na tela continuam nesta aba, mas podem ser perdidas se você recarregar ou fechar a página.";

function readSavedWizard(pendingVersion: number | undefined): {
  formData: DraftAnswers;
  highestStep: number;
  storageError: string | null;
} {
  try {
    return { ...restoreWizardDraft(sessionStorage, pendingVersion), storageError: null };
  } catch {
    return { formData: {}, highestStep: 0, storageError: WIZARD_STORAGE_ERROR };
  }
}

export function useWizardForm(pendingVersion?: number) {
  const { step } = useParams<{ step: string }>();
  const navigate = useNavigate();

  const parsedStep = (() => {
    const parsed = parseInt(step ?? "1", 10);
    return Number.isNaN(parsed) ? 1 : parsed;
  })();

  const currentStep = Math.min(
    Math.max(parsedStep - 1, 0),
    ADOPTION_STEPS.length - 1,
  );

  const [savedWizard] = React.useState(() => readSavedWizard(pendingVersion));
  const [formData, setFormData] = React.useState(savedWizard.formData);
  const [storageError, setStorageError] = React.useState(savedWizard.storageError);
  const submittedRef = React.useRef(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [validationAttempt, setValidationAttempt] = React.useState(0);
  const [errors, setErrors] = React.useState<FieldError>({});
  const [submissionErrors, setSubmissionErrors] = React.useState<FieldError>({});
  const [highestCompletedStep, setHighestCompletedStep] = React.useState(savedWizard.highestStep);

  React.useEffect(() => {
    const stepNumber = parsedStep;
    const isValidStep =
      !Number.isNaN(stepNumber) &&
      stepNumber >= 1 &&
      stepNumber <= ADOPTION_STEPS.length;

    if (!isValidStep || String(stepNumber) !== (step ?? "1")) {
      navigate(`/beta/formulario/step/1`, { replace: true });
    }
  }, [step, navigate, parsedStep]);

  React.useEffect(() => {
    if (submittedRef.current) return;
    try {
      persistWizardDraft(sessionStorage, formData, ADOPTION_STEPS[highestCompletedStep].id);
    } catch {
      setStorageError(WIZARD_STORAGE_ERROR);
    }
  }, [formData, highestCompletedStep]);

  const totalSteps = ADOPTION_STEPS.length;
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  React.useEffect(() => {
    if (submittedRef.current) return;
    if (currentStep > highestCompletedStep) {
      navigate(`/beta/formulario/step/${highestCompletedStep + 1}`, {
        replace: true,
      });
    }
  }, [currentStep, highestCompletedStep, navigate]);

  const validateCurrentStep = React.useCallback((): boolean => {
    const schema: z.ZodType = ADOPTION_STEPS[currentStep].schema;
    const result = schema.safeParse(formData);

    if (!result.success) {
      const fieldErrors: FieldError = {};
      result.error.issues.forEach((err) => {
        const field = err.path[0] as string;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      setValidationAttempt((attempt) => attempt + 1);
      return false;
    }

    setErrors({});
    return true;
  }, [currentStep, formData]);

  const validateAllSteps = React.useCallback((formVersion: AdoptionFormVersion = CURRENT_ADOPTION_FORM_VERSION) => {
    const result = ADOPTION_FORM_VERSIONS[formVersion].answersSchema.safeParse(formData);
    if (result.success) {
      setErrors({});
      return result.data;
    }
    const firstField = String(result.error.issues[0]?.path[0]);
    const firstStep = Math.max(0, ADOPTION_STEPS.findIndex(({ schema }) => firstField in schema.shape));
    const fields = ADOPTION_STEPS[firstStep].schema.shape;
    const fieldErrors: FieldError = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0]);
      if (field in fields) fieldErrors[field] = issue.message;
    }
    setErrors(fieldErrors);
    setValidationAttempt((attempt) => attempt + 1);
    navigate(`/beta/formulario/step/${firstStep + 1}`);
    return null;
  }, [formData, navigate]);

  const showSubmissionErrors = React.useCallback((fieldErrors: FieldError): boolean => {
    const fields = Object.keys(fieldErrors).filter((field) => isAdoptionQuestionApplicable(field, formData));
    const firstStep = ADOPTION_STEPS.findIndex(({ schema }) =>
      fields.some((field) => Object.hasOwn(schema.shape, field)),
    );
    setSubmissionErrors(fieldErrors);
    if (firstStep === -1) return false;

    setErrors({});
    setHighestCompletedStep((step) => Math.max(step, firstStep));
    setValidationAttempt((attempt) => attempt + 1);
    navigate(`/beta/formulario/step/${firstStep + 1}`, { replace: true });
    return true;
  }, [formData, navigate]);

  const updateField = React.useCallback(
    (field: AnswerField, value: string | number) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      // Limpar erro do campo quando o usuário altera
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      setSubmissionErrors((prev) => {
        if (!Object.hasOwn(prev, field)) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    [],
  );

  const nextStep = React.useCallback(() => {
    if (validateCurrentStep() && currentStep < totalSteps - 1) {
      setHighestCompletedStep((prev) => Math.max(prev, currentStep + 1)); // liberar próxima step
      navigate(`/beta/formulario/step/${currentStep + 2}`);
    }
  }, [validateCurrentStep, currentStep, totalSteps, navigate]);

  const prevStep = React.useCallback(() => {
    if (currentStep > 0) {
      setErrors({});
      navigate(`/beta/formulario/step/${currentStep}`);
    }
  }, [currentStep, navigate]);

  const goToStep = React.useCallback(
    (step: number) => {
      if (step >= 0 && step < totalSteps && step <= highestCompletedStep) {
        setErrors({});
        navigate(`/beta/formulario/step/${step + 1}`);
      }
    },
    [highestCompletedStep, totalSteps, navigate],
  );

  const resetForm = React.useCallback(() => {
    submittedRef.current = false;
    setIsSubmitted(false);
    [
      WIZARD_STORAGE_KEYS.draft,
      WIZARD_STORAGE_KEYS.formData,
      WIZARD_STORAGE_KEYS.highestStep,
      ADOPTION_IDEMPOTENCY_STORAGE_KEY,
    ].forEach((key) => {
      try {
        sessionStorage.removeItem(key);
      } catch {
        setStorageError(WIZARD_STORAGE_ERROR);
      }
    });
    setFormData({});
    setErrors({});
    setSubmissionErrors({});
    setHighestCompletedStep(0);
    navigate(`/beta/formulario/step/1`, { replace: true });
  }, [navigate]);

  const completeForm = React.useCallback((): boolean => {
    // Mark completion before changing state so persistence effects cannot recreate the draft.
    submittedRef.current = true;
    setIsSubmitted(true);
    setFormData({});
    setErrors({});
    setSubmissionErrors({});
    setHighestCompletedStep(0);
    setValidationAttempt(0);
    let cleared = true;
    for (const key of Object.values(WIZARD_STORAGE_KEYS)) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        cleared = false;
      }
    }
    // If draft removal fails, retain its idempotency key to protect a later retry.
    if (cleared) {
      try {
        sessionStorage.removeItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY);
      } catch {
        cleared = false;
      }
    }
    return cleared;
  }, []);

  const fillFormWithSampleData = React.useCallback(
    (sampleData: z.output<typeof adoptionFormSchema>) => {
      setFormData(sampleData);
      setErrors({});
      setSubmissionErrors({});
      setHighestCompletedStep(0);
      navigate("/beta/formulario/step/1", { replace: true });
    },
    [navigate],
  );

  const currentFields = ADOPTION_STEPS[currentStep].schema.shape;
  const visibleErrors = Object.fromEntries(
    Object.entries({ ...submissionErrors, ...errors }).filter(([field]) =>
      Object.hasOwn(currentFields, field) && isAdoptionQuestionApplicable(field, formData),
    ),
  );

  return {
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    isSubmitted,
    progress,
    formData,
    restoredDraft: Object.values(savedWizard.formData).some((value) => String(value).trim() !== ""),
    storageError,
    errors: visibleErrors,
    validationAttempt,
    updateField,
    nextStep,
    prevStep,
    goToStep,
    validateCurrentStep,
    validateAllSteps,
    showSubmissionErrors,
    setErrors,
    highestCompletedStep,
    resetForm,
    completeForm,
    fillFormWithSampleData,
  };
}
