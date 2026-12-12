import type { AdoptionRequest } from "../../types/adoptions";
import type { AdoptionReviewStep } from "./reviewSteps";
import styles from "./AdoptionApplicationDetails.module.css";

function splitFieldLabel(label: string): { number: string | null; question: string } {
  const match = label.match(/^((?:\d+\.)*\d+)\.\s+(.+)$/);

  if (!match) return { number: null, question: label };

  return {
    number: match[1],
    question: match[2],
  };
}

function DataItem({ label, value }: { label: string; value?: string | number }) {
  const displayValue = value == null ? "" : String(value);
  const hasValue = Boolean(displayValue.trim());
  const { number, question } = splitFieldLabel(label);

  return (
    <div className={styles.dataGroup}>
      <dt className={styles.dataLabel}>
        {number && <span className={styles.fieldNumber}>{number}.</span>}
        <span className={styles.fieldQuestion}>{question}</span>
      </dt>
      <dd className={`${styles.dataValue} ${!hasValue ? styles.missingValue : ""}`}>
        {hasValue ? displayValue : "Não informado"}
      </dd>
    </div>
  );
}

export function AdoptionDetailsSection({
  application,
  step,
  showTitle = false,
}: {
  application: AdoptionRequest;
  step: AdoptionReviewStep;
  showTitle?: boolean;
}) {
  return (
    <section className={styles.section}>
      {showTitle && <h2 className={styles.sectionTitle}>{step.label}</h2>}
      <dl className={styles.dataGrid}>
        {step.fields.map(({ key, label, options }) => {
          const value = application[key];
          const optionLabel = options?.find((option) => option.value === value)?.label;
          return <DataItem key={key} label={label} value={optionLabel ?? value} />;
        })}
      </dl>
    </section>
  );
}
