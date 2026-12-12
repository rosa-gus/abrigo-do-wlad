import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step4Moradia(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "responsavel",
            type: "text",
            label: "4.1. Quem será o principal responsável do animal?",
            required: true,
          },
          {
            name: "horas_sozinho",
            type: "text",
            label: "4.2. Quantas horas por dia o animal ficará sozinho?",
            required: true,
          },
          {
            name: "passeios",
            type: "text",
            label: "4.3. Pretende passear? Quantas vezes/horários?",
            required: true,
          },
          { name: "tipo_moradia", type: "radio", label: "4.4. Sobre sua moradia", required: true },
          {
            name: "proprietario_permite",
            type: "radio",
            label: "4.5. Se alugada, proprietário permite animais?",
          },
          { name: "detalhes_moradia", type: "select", label: "4.6. Detalhes da moradia", required: true },
          {
            name: "moradores",
            type: "text",
            label: "4.7. Quem mora na casa/ap?",
            required: true,
            placeholder: "Cônjuges, Filhos, Avós...",
          },
          {
            name: "areas_frequentar",
            type: "text",
            label: "4.8. Em quais áreas o animal poderá frequentar?",
            required: true,
          },
          {
            name: "periodos",
            type: "text",
            label: "4.9. Em quais períodos poderá frequentar as áreas acima?",
            required: true,
          },
          { name: "dormir", type: "text", label: "4.10. Onde o animal irá dormir?", required: true },
          { name: "acesso", type: "select", label: "4.11. Acesso a cômodos", required: true },
        ]}
      />
    </div>
  );
}
