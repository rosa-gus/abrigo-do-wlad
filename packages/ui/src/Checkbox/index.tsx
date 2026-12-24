import type { ComponentProps, ReactNode } from "react";

import { cn } from "../utils";
import styles from "./Checkbox.module.css";

type CheckboxProps = Omit<ComponentProps<"input">, "children" | "type"> & {
  children: ReactNode;
};

export function Checkbox({ children, className, ...props }: CheckboxProps) {
  return (
    <label className={cn(styles.label, className)}>
      <input {...props} className={styles.control} type="checkbox" />
      {children}
    </label>
  );
}
