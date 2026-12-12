import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step9Situacoes(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          { name: "perder", type: "text", label: "9.1. Se perdesse?", required: true },
          { name: "doenca", type: "text", label: "9.2. Adoecesse/Acidente?", required: true },
          { name: "morder", type: "text", label: "9.3. Mordesse alguém?", required: true },
          { name: "destruicao", type: "text", label: "9.4. Destruísse objetos de valor?", required: true },
          {
            name: "xixi_errado",
            type: "text",
            label: "9.5. Fizesse necessidades no lugar errado?",
            required: true,
          },
        ]}
      />
    </div>
  );
}
