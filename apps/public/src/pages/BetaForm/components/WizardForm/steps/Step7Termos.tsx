import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step7Termos(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "divulgacao",
            type: "text",
            label: "7.1. Onde viu a divulgação? (Qual perfil?)",
            required: true,
          },
          {
            name: "noticias",
            type: "radio",
            label: "7.2. Aceita mandar notícias (fotos/vídeos)?",
            required: true,
          },
          { name: "visitas", type: "radio", label: "7.3. Aceita visitas do protetor?", required: true },
          {
            name: "fotos_adocao",
            type: "radio",
            label: "7.4. Permite divulgarmos fotos da adoção?",
            required: true,
          },
          {
            name: "contribuicao",
            type: "radio",
            label: "7.5. Concorda com a taxa de adoção informada pelo protetor?",
            required: true,
          },
          {
            name: "compromisso_vida",
            type: "radio",
            label: "7.6. Ciente que vivem 15+ anos? Preparado?",
            required: true,
          },
        ]}
      />
    </div>
  );
}
