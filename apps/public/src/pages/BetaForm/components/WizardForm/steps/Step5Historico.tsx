import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step5Historico(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "outros_animais",
            type: "text",
            label: "5.1. Tem outros animais? Quantos/Quais?",
            required: true,
          },
          { name: "castrados", type: "text", label: "5.2. Se tem, estão castrados?", required: true },
          {
            name: "ja_teve",
            type: "text",
            label: "5.3. Já teve outros animais? Quantos/Quais?",
            required: true,
          },
          {
            name: "destino_antigos",
            type: "textarea",
            label: "5.4. O que aconteceu com os antigos? (Se morreram, causa da morte)",
            required: true,
            rows: 2,
            placeholder: "Responda mesmo que tenha convivido na casa dos pais",
          },
          {
            name: "veterinario",
            type: "text",
            label: "5.5. Qual veterinário/clínica pretende usar?",
            required: true,
          },
          { name: "racao", type: "text", label: "5.6. Qual marca de ração pretende usar?", required: true },
        ]}
      />
    </div>
  );
}
