import type { ChangeEvent, InputHTMLAttributes } from "react";
import {
  ADOPTION_OPTION_DEFAULTS,
  ADOPTION_OPTIONS,
} from "@abrigo/contracts/adoption-form";
import * as SelectComponent from "@jaci/ui/Select";
import {
  FieldRadioGroup,
  FieldRadioOptions,
  FieldSelectOptions,
  FieldSelectTrigger,
} from "./FieldControls";
import { useFieldContext } from "./FieldContext";
import { FieldWrapper } from "./FieldWrapper";
import type { WizardStepProps } from "./useWizardForm";
import type { AnswerField } from "./wizardStorage";
import styles from "./WizardForm.module.css";

type ChoiceField = keyof typeof ADOPTION_OPTIONS;
type TextField = Exclude<AnswerField, ChoiceField>;
type Question = {
  label: string;
  required?: boolean;
  placeholder?: string;
} & (
  | { name: ChoiceField; type: "radio" }
  | { name: ChoiceField; type: "select" }
  | { name: TextField; type: "textarea"; rows: number }
  | ({ name: TextField; type: "text" | "email" | "number" } &
    Pick<InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "min">)
);

const choiceDefaults: Partial<Record<ChoiceField, string>> = ADOPTION_OPTION_DEFAULTS;

function QuestionControl({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: string | number | undefined;
  onChange: (value: string) => void;
}) {
  const { name, error, errorId } = useFieldContext();

  if (question.type === "radio" || question.type === "select") {
    const options = ADOPTION_OPTIONS[question.name];
    const candidate = String(value || choiceDefaults[question.name] || "");
    const selectedValue = options.some((option) => option.value === candidate) ? candidate : "";

    if (question.type === "radio") {
      return (
        <FieldRadioGroup value={selectedValue} onValueChange={onChange} className={styles.radioGroup}>
          <FieldRadioOptions options={options} />
        </FieldRadioGroup>
      );
    }

    return (
      <SelectComponent.Select value={selectedValue} onValueChange={onChange}>
        <FieldSelectTrigger>
          <SelectComponent.SelectValue placeholder={question.placeholder ?? "Selecione"} />
        </FieldSelectTrigger>
        <SelectComponent.SelectContent>
          <FieldSelectOptions options={options} />
        </SelectComponent.SelectContent>
      </SelectComponent.Select>
    );
  }

  const controlProps = {
    id: name,
    value: value || "",
    placeholder: question.placeholder,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(event.currentTarget.value),
    "aria-describedby": error ? errorId : undefined,
    "aria-invalid": error ? true : undefined,
  };

  if (question.type === "textarea") {
    return <textarea {...controlProps} rows={question.rows} />;
  }

  return (
    <input
      {...controlProps}
      type={question.type}
      autoComplete={question.autoComplete}
      min={question.min}
    />
  );
}

export function QuestionFields({
  questions,
  formData,
  errors,
  updateField,
}: WizardStepProps & { questions: readonly Question[] }) {
  return questions.map((question) => (
    <FieldWrapper
      key={question.name}
      name={question.name}
      label={question.label}
      required={question.required}
      errors={errors}
    >
      <QuestionControl
        question={question}
        value={formData[question.name]}
        onChange={(value) => updateField(question.name, value)}
      />
    </FieldWrapper>
  ));
}
