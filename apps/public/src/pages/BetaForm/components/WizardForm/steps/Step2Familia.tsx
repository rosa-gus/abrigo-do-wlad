import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step2Familia(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          { name: "qtd_adultos", type: "number", label: "Quantos adultos na casa?", required: true },
          {
            name: "criancas",
            type: "text",
            label: "Quantas crianças? Quais idades?",
            required: true,
            placeholder: "Se não tiver, coloque '0'. Se recebe visitas, especifique.",
          },
          {
            name: "renda_mensal",
            type: "text",
            label: "Renda Mensal da família",
            required: true,
            placeholder: "Ex: R$ 3.000,00",
          },
          {
            name: "acordo",
            type: "radio",
            label: "Todos estão de acordo com a adoção?",
            required: true,
          },
          {
            name: "alergia",
            type: "textarea",
            label: "Há alguém alérgico ou que não gosta de animais? Explique",
            required: true,
            rows: 2,
          },
        ]}
      />
    </div>
  );
}
