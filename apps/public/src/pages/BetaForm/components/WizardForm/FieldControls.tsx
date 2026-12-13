import * as React from "react";

import type { AdoptionOption } from "@abrigo/contracts/adoption-form";
import { Label } from "@jaci/ui/Label";
import * as RadioComponent from "@jaci/ui/RadioGroup";
import * as SelectComponent from "@jaci/ui/Select";

import { useFieldContext } from "./FieldContext";
import styles from "./WizardForm.module.css";

export const FieldRadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioComponent.RadioGroup>,
  React.ComponentPropsWithoutRef<typeof RadioComponent.RadioGroup>
>((props, ref) => {
  const { name, labelId, errorId, error } = useFieldContext();

  return (
    <RadioComponent.RadioGroup
      {...props}
      ref={ref}
      id={name}
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    />
  );
});

FieldRadioGroup.displayName = "FieldRadioGroup";

export const FieldSelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectComponent.SelectTrigger>,
  React.ComponentPropsWithoutRef<typeof SelectComponent.SelectTrigger>
>((props, ref) => {
  const { name, labelId, errorId, error } = useFieldContext();

  return (
    <SelectComponent.SelectTrigger
      {...props}
      className={[styles.selectTrigger, props.className].filter(Boolean).join(" ")}
      ref={ref}
      id={name}
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    />
  );
});

FieldSelectTrigger.displayName = "FieldSelectTrigger";

export function FieldRadioOptions({ options }: { options: readonly AdoptionOption[] }) {
  const groupId = React.useId();

  return options.map(({ value, label }, index) => {
    const id = `${groupId}-${index}`;
    return (
      <div key={value} className={styles.radioOption}>
        <RadioComponent.RadioGroupItem value={value} id={id} />
        <Label htmlFor={id}>{label}</Label>
      </div>
    );
  });
}

export function FieldSelectOptions({ options }: { options: readonly AdoptionOption[] }) {
  return options.map(({ value, label }) => (
    <SelectComponent.SelectItem key={value} value={value}>
      {label}
    </SelectComponent.SelectItem>
  ));
}
