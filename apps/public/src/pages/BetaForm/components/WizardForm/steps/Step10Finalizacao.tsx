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
            label: "10.1. O que vai comprar para recebê-lo?",
            required: true,
            rows: 2,
          },
          {
            name: "devolucao",
            type: "textarea",
            label: "10.2. Em que condição devolveria o animal?",
            required: true,
            rows: 2,
          },
        ]}
      />

      <Card
        variant="callout"
        tone="danger"
        size="sm"
        layout="inline"
      >
        <CardBody>
          <CardIcon>
            <CircleAlert />
          </CardIcon>
          <CardTitle>IMPORTANTE!</CardTitle>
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
            label: "10.3. Concorda com o termo acima?",
            required: true,
          },
          { name: "obs", type: "textarea", label: "10.4. Espaço para observações", rows: 3 },
        ]}
      />
    </div>
  );
}
