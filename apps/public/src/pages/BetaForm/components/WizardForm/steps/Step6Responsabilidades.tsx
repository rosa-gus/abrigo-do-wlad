import { FieldWrapper } from "../FieldWrapper";
import { ADOPTION_OPTIONS, type FormData } from "@abrigo/contracts/adoption-form";
import type { FieldError } from "../useWizardForm";
import styles from "../WizardForm.module.css";
import * as SelectComponent from "@jaci/ui/Select";
import { FieldRadioGroup, FieldRadioOptions, FieldSelectOptions, FieldSelectTrigger } from "../FieldControls";

interface StepProps {
  formData: Partial<FormData>;
  errors: FieldError;
  updateField: (field: keyof FormData, value: string | number) => void;
}

export function Step6Responsabilidades({
  formData,
  errors,
  updateField,
}: StepProps) {
  return (
    <div className={styles.stepContent}>
      <FieldWrapper
        name="coleira"
        label="6.1. Concorda com uso de coleira de identificação (Placa)?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.coleira || ""}
          onValueChange={(val) => updateField("coleira", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.coleira} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="ciencia_adaptacao"
        label="6.2. Ciente que o animal passa por adaptação?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.ciencia_adaptacao || ""}
          onValueChange={(val) => updateField("ciencia_adaptacao", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.ciencia_adaptacao} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="tempo_adaptacao"
        label="6.3. Quanto tempo espera para adaptação?"
        required
        errors={errors}
      >
        <input
          type="text"
          id="tempo_adaptacao"
          value={formData.tempo_adaptacao || ""}
          onChange={(e) => updateField("tempo_adaptacao", e.target.value)}
        />
      </FieldWrapper>

      <FieldWrapper
        name="adestrador"
        label="6.4. Disposto a contratar adestrador se precisar?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.adestrador || ""}
          onValueChange={(val) => updateField("adestrador", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.adestrador} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="motivo_nao_adestrar"
        label="6.5. Se não contratar, qual motivo?"
        errors={errors}
      >
        <SelectComponent.Select
          value={formData.motivo_nao_adestrar || ""}
          onValueChange={(val) => updateField("motivo_nao_adestrar", val)}
        >
          <FieldSelectTrigger>
            <SelectComponent.SelectValue placeholder="Selecione..." />
          </FieldSelectTrigger>
          <SelectComponent.SelectContent>
            <FieldSelectOptions options={ADOPTION_OPTIONS.motivo_nao_adestrar} />
          </SelectComponent.SelectContent>
        </SelectComponent.Select>
      </FieldWrapper>

      <FieldWrapper
        name="carro"
        label="6.6. Possui carro?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.carro || ""}
          onValueChange={(val) => updateField("carro", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.carro} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="financeiro_vet"
        label="6.7. Em emergência, pode levar ao veterinário?"
        required
        errors={errors}
      >
        <SelectComponent.Select
          value={formData.financeiro_vet || ""}
          onValueChange={(val) => updateField("financeiro_vet", val)}
        >
          <FieldSelectTrigger>
            <SelectComponent.SelectValue placeholder="Selecione..." />
          </FieldSelectTrigger>
          <SelectComponent.SelectContent>
            <FieldSelectOptions options={ADOPTION_OPTIONS.financeiro_vet} />
          </SelectComponent.SelectContent>
        </SelectComponent.Select>
      </FieldWrapper>

      <FieldWrapper
        name="vacinas"
        label="6.8. Concorda em vacinar/vermifugar periodicamente?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.vacinas || ""}
          onValueChange={(val) => updateField("vacinas", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.vacinas} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="gasto_mensal"
        label="6.9. Previsão de gasto mensal"
        required
        errors={errors}
      >
        <SelectComponent.Select
          value={formData.gasto_mensal || ""}
          onValueChange={(val) => updateField("gasto_mensal", val)}
        >
          <FieldSelectTrigger>
            <SelectComponent.SelectValue placeholder="Selecione..." />
          </FieldSelectTrigger>
          <SelectComponent.SelectContent>
            <FieldSelectOptions options={ADOPTION_OPTIONS.gasto_mensal} />
          </SelectComponent.SelectContent>
        </SelectComponent.Select>
      </FieldWrapper>
    </div>
  );
}
