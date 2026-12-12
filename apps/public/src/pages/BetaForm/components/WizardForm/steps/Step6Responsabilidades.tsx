import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step6Responsabilidades(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "coleira",
            type: "radio",
            label: "6.1. Concorda com uso de coleira de identificação (Placa)?",
            required: true,
          },
          {
            name: "ciencia_adaptacao",
            type: "radio",
            label: "6.2. Ciente que o animal passa por adaptação?",
            required: true,
          },
          {
            name: "tempo_adaptacao",
            type: "text",
            label: "6.3. Quanto tempo espera para adaptação?",
            required: true,
          },
          {
            name: "adestrador",
            type: "radio",
            label: "6.4. Disposto a contratar adestrador se precisar?",
            required: true,
          },
          {
            name: "motivo_nao_adestrar",
            type: "select",
            label: "6.5. Se não contratar, qual motivo?",
            placeholder: "Selecione...",
          },
          { name: "carro", type: "radio", label: "6.6. Possui carro?", required: true },
          {
            name: "financeiro_vet",
            type: "select",
            label: "6.7. Em emergência, pode levar ao veterinário?",
            required: true,
            placeholder: "Selecione...",
          },
          {
            name: "vacinas",
            type: "radio",
            label: "6.8. Concorda em vacinar/vermifugar periodicamente?",
            required: true,
          },
          {
            name: "gasto_mensal",
            type: "select",
            label: "6.9. Previsão de gasto mensal",
            required: true,
            placeholder: "Selecione...",
          },
        ]}
      />
    </div>
  );
}
