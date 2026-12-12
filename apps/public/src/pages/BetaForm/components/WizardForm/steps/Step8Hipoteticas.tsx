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
          { name: "gravidez", type: "textarea", label: "8.1. Alguém engravidar?", required: true, rows: 2 },
          { name: "viagem", type: "textarea", label: "8.2. A família viajar?", required: true, rows: 2 },
          {
            name: "mudanca_menor",
            type: "textarea",
            label: "8.3. Mudança para casa menor?",
            required: true,
            rows: 2,
          },
          {
            name: "mudanca_longe",
            type: "textarea",
            label: "8.4. Mudança de cidade/país?",
            required: true,
            rows: 2,
          },
          {
            name: "separacao",
            type: "textarea",
            label: "8.5. Separação do casal?",
            required: true,
            rows: 2,
          },
          {
            name: "falecimento",
            type: "textarea",
            label: "8.6. Falecimento do responsável?",
            required: true,
            rows: 2,
          },
        ]}
      />
    </div>
  );
}
