import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step8Hipoteticas(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <p className={styles.helperText}>
        Responda com detalhes. Questões para reflexão.
      </p>

      <QuestionFields
        {...props}
        questions={[
          { name: "gravidez", type: "textarea", label: "Alguém engravidar?", required: true, rows: 2 },
          { name: "viagem", type: "textarea", label: "A família viajar?", required: true, rows: 2 },
          {
            name: "mudanca_menor",
            type: "textarea",
            label: "Mudança para casa menor?",
            required: true,
            rows: 2,
          },
          {
            name: "mudanca_longe",
            type: "textarea",
            label: "Mudança de cidade/país?",
            required: true,
            rows: 2,
          },
          {
            name: "separacao",
            type: "textarea",
            label: "Separação do casal?",
            required: true,
            rows: 2,
          },
          {
            name: "falecimento",
            type: "textarea",
            label: "Falecimento do responsável?",
            required: true,
            rows: 2,
          },
        ]}
      />
    </div>
  );
}
