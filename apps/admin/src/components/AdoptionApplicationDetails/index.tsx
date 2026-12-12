import type { AdoptionRequest } from "../../types/adoptions";
import type { AdoptionReviewStep } from "./reviewSteps";
import styles from "./AdoptionApplicationDetails.module.css";

function DataItem({ label, number, value }: { label: string; number?: string; value?: string | number }) {
  const displayValue = value == null ? "" : String(value);
  const hasValue = Boolean(displayValue.trim());

  return (
    <div className={styles.dataGroup}>
      <dt className={styles.dataLabel}>
        {number && <span className={styles.fieldNumber}>{number}.</span>}
        <span className={styles.fieldQuestion}>{label}</span>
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
        {step.fields.map(({ key, label, number, options }) => {
          const value = application[key];
          const optionLabel = options?.find((option) => option.value === value)?.label;
          return <DataItem key={key} label={label} number={number} value={optionLabel ?? value} />;
        })}
      </dl>
    </section>
  );
}
