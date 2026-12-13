import { requiresOwnerPermission } from "@abrigo/contracts/adoption-form";
import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

const ownerPermissionQuestion = {
  name: "proprietario_permite",
  type: "radio",
  label: "Se alugada, proprietário permite animais?",
  required: true,
} as const;

export function Step4Moradia(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "responsavel",
            type: "text",
            label: "Quem será o principal responsável do animal?",
            required: true,
          },
          {
            name: "horas_sozinho",
            type: "text",
            label: "Quantas horas por dia o animal ficará sozinho?",
            required: true,
          },
          {
            name: "passeios",
            type: "text",
            label: "Pretende passear? Quantas vezes/horários?",
            required: true,
          },
        ]}
      />

      <div className={styles.subSection}>
        <QuestionFields
          {...props}
          questions={[
            { name: "tipo_moradia", type: "radio", label: "Sobre sua moradia", required: true },
            ...(requiresOwnerPermission(props.formData.tipo_moradia) ? [ownerPermissionQuestion] : []),
          ]}
        />
      </div>

      <QuestionFields
        {...props}
        questions={[
          { name: "detalhes_moradia", type: "select", label: "Detalhes da moradia", required: true },
          {
            name: "moradores",
            type: "text",
            label: "Quem mora na casa/ap?",
            required: true,
            placeholder: "Cônjuges, Filhos, Avós...",
          },
          {
            name: "areas_frequentar",
            type: "text",
            label: "Em quais áreas o animal poderá frequentar?",
            required: true,
          },
          {
            name: "periodos",
            type: "text",
            label: "Em quais períodos poderá frequentar as áreas acima?",
            required: true,
          },
          { name: "dormir", type: "text", label: "Onde o animal irá dormir?", required: true },
          { name: "acesso", type: "select", label: "Acesso a cômodos", required: true },
        ]}
      />
    </div>
  );
}
