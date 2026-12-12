import * as React from "react";
import { ADOPTION_FORM_VERSIONS, CURRENT_ADOPTION_FORM_VERSION } from "@abrigo/contracts/adoption-form";
import { FieldContext } from "./FieldContext";
import type { FieldError } from "./useWizardForm";
import styles from "./WizardForm.module.css";

interface FieldWrapperProps {
  name: string;
  label: string;
  required?: boolean;
  errors: FieldError;
  children: React.ReactNode;
}

export function FieldWrapper({
  name,
  label,
  required = false,
  errors,
  children,
}: FieldWrapperProps) {
  const number = ADOPTION_FORM_VERSIONS[CURRENT_ADOPTION_FORM_VERSION].questionNumbers[name];
  const error = errors[name];
  const labelId = `${name}-label`;
  const errorId = `${name}-error`;

  return (
    <FieldContext.Provider value={{ name, labelId, errorId, error }}>
      <div
        className={`${styles.field} ${error ? styles.fieldError : ""}`}
        data-field-error={error ? true : undefined}
      >
        <label id={labelId} htmlFor={name}>
          {number && <span className={styles.fieldNumber}>{number}.</span>}
          {number ? ` ${label}` : label} {required && <span className={styles.required}>*</span>}
        </label>
        {children}
        {error && (
          <span id={errorId} role="alert" className={styles.errorMessage}>
            {error}
          </span>
        )}
      </div>
    </FieldContext.Provider>
  );
}
