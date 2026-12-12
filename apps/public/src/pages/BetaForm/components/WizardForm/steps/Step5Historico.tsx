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
            label: "Tem outros animais? Quantos/Quais?",
            required: true,
          },
          { name: "castrados", type: "text", label: "Se tem, estão castrados?", required: true },
          {
            name: "ja_teve",
            type: "text",
            label: "Já teve outros animais? Quantos/Quais?",
            required: true,
          },
          {
            name: "destino_antigos",
            type: "textarea",
            label: "O que aconteceu com os antigos? (Se morreram, causa da morte)",
            required: true,
            rows: 2,
            placeholder: "Responda mesmo que tenha convivido na casa dos pais",
          },
          {
            name: "veterinario",
            type: "text",
            label: "Qual veterinário/clínica pretende usar?",
            required: true,
          },
          { name: "racao", type: "text", label: "Qual marca de ração pretende usar?", required: true },
        ]}
      />
    </div>
  );
}
