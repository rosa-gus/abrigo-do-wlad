import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step3Adocao(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "motivo",
            type: "textarea",
            label: "3.1. Por qual motivo decidiram ter um animalzinho?",
            required: true,
            rows: 2,
          },
          { name: "animal_especifico", type: "text", label: "3.2. Animal específico? Se sim, qual nome?" },
        ]}
      />

      <div className={styles.subSection}>
        <h4>3.3. Preferências (Caso não tenha um específico)</h4>

        <QuestionFields
          {...props}
          questions={[
            { name: "porte", type: "select", label: "3.3.1. Porte", required: true },
            { name: "sexo", type: "radio", label: "3.3.2. Sexo" },
            { name: "idade_animal", type: "select", label: "3.3.3. Idade", required: true },
            { name: "personalidade", type: "select", label: "3.3.4. Personalidade", required: true },
          ]}
        />
      </div>

      <QuestionFields
        {...props}
        questions={[
          {
            name: "atividade",
            type: "radio",
            label: "3.3.5. Atividade principal do animal?",
            required: true,
          },
        ]}
      />
    </div>
  );
}
