import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step9Situacoes(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          { name: "perder", type: "text", label: "Se perdesse?", required: true },
          { name: "doenca", type: "text", label: "Adoecesse/Acidente?", required: true },
          { name: "morder", type: "text", label: "Mordesse alguém?", required: true },
          { name: "destruicao", type: "text", label: "Destruísse objetos de valor?", required: true },
          {
            name: "xixi_errado",
            type: "text",
            label: "Fizesse necessidades no lugar errado?",
            required: true,
          },
        ]}
      />
    </div>
  );
}
