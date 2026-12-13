import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";
import {
  Card,
  CardBody,
  CardContent,
  CardIcon,
  CardTitle,
} from "@jaci/ui/Card";
import { CircleAlert } from "lucide-react";

export function Step10Finalizacao(props: WizardStepProps) {
  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "enxoval",
            type: "textarea",
            label: "O que vai comprar para recebê-lo?",
            required: true,
            rows: 2,
          },
          {
            name: "devolucao",
            type: "textarea",
            label: "Em que condição devolveria o animal?",
            required: true,
            rows: 2,
          },
          { name: "obs", type: "textarea", label: "Espaço para observações", rows: 3 },
        ]}
      />

      <Card
        variant="callout"
        tone="danger"
        size="sm"
        layout="inline"
        role="note"
        aria-labelledby="adoption-term-warning-title"
      >
        <CardBody>
          <CardIcon>
            <CircleAlert />
          </CardIcon>
          <CardTitle id="adoption-term-warning-title">IMPORTANTE!</CardTitle>
          <CardContent>
            <p>
              Você não poderá doar a outra pessoa o animal adotado sem antes
              comunicar sua intenção ao protetor.
            </p>
          </CardContent>
        </CardBody>
      </Card>

      <QuestionFields
        {...props}
        questions={[
          {
            name: "termo_nao_repassar",
            type: "radio",
            label: "Concorda com o termo acima?",
            required: true,
          },
        ]}
      />
    </div>
  );
}
