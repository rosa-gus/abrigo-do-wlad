import { requiresTrainingReason } from "@abrigo/contracts/adoption-form";
import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

const trainingReasonQuestion = {
  name: "motivo_nao_adestrar",
  type: "select",
  label: "Se não contratar, qual motivo?",
  placeholder: "Selecione...",
  required: true,
} as const;

export function Step6Responsabilidades(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "coleira",
            type: "radio",
            label: "Concorda com uso de coleira de identificação (Placa)?",
            required: true,
          },
          {
            name: "ciencia_adaptacao",
            type: "radio",
            label: "Ciente que o animal passa por adaptação?",
            required: true,
          },
          {
            name: "tempo_adaptacao",
            type: "text",
            label: "Quanto tempo espera para adaptação?",
            required: true,
          },
          {
            name: "adestrador",
            type: "radio",
            label: "Disposto a contratar adestrador se precisar?",
            required: true,
          },
          ...(requiresTrainingReason(props.formData.adestrador) ? [trainingReasonQuestion] : []),
          { name: "carro", type: "radio", label: "Possui carro?", required: true },
          {
            name: "financeiro_vet",
            type: "select",
            label: "Em emergência, pode levar ao veterinário?",
            required: true,
            placeholder: "Selecione...",
          },
          {
            name: "vacinas",
            type: "radio",
            label: "Concorda em vacinar/vermifugar periodicamente?",
            required: true,
          },
          {
            name: "gasto_mensal",
            type: "select",
            label: "Previsão de gasto mensal",
            required: true,
            placeholder: "Selecione...",
          },
        ]}
      />
    </div>
  );
}
