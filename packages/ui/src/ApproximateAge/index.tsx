import styles from "./ApproximateAge.module.css";

interface ApproximateAgeProps {
  value: string;
  compact?: boolean;
}

export function ApproximateAge({ value, compact = false }: ApproximateAgeProps) {
  const age = value.trim().replace(/^aproximadamente\s+/i, "");
  if (!age) return null;

  const label = `aproximadamente ${age}`;
  if (!compact) return <span>{label}</span>;

  return (
    <span>
      <span aria-hidden="true">~{age}</span>
      <span className={styles.visuallyHidden}>{label}</span>
    </span>
  );
}
