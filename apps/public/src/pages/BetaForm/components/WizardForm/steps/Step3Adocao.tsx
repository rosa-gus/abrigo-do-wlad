import { ADOPTION_FORM_VERSIONS, CURRENT_ADOPTION_FORM_VERSION } from "@abrigo/contracts/adoption-form";
import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step3Adocao(props: WizardStepProps) {
  const { preferencias: preferencesNumber } = ADOPTION_FORM_VERSIONS[CURRENT_ADOPTION_FORM_VERSION].questionNumbers;

  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "motivo",
            type: "textarea",
            label: "Por qual motivo decidiram ter um animalzinho?",
            required: true,
            rows: 2,
          },
          { name: "animal_especifico", type: "text", label: "Animal específico? Se sim, qual nome?" },
        ]}
      />

      <div className={styles.subSection}>
        <h4>{preferencesNumber && `${preferencesNumber}. `}Preferências (Caso não tenha um específico)</h4>

        <QuestionFields
          {...props}
          questions={[
            { name: "porte", type: "select", label: "Porte", required: true },
            { name: "sexo", type: "radio", label: "Sexo" },
            { name: "idade_animal", type: "select", label: "Idade", required: true },
            { name: "personalidade", type: "select", label: "Personalidade", required: true },
            {
              name: "atividade",
              type: "radio",
              label: "Atividade principal do animal?",
              required: true,
            },
          ]}
        />
      </div>
    </div>
  );
}
