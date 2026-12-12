import { FieldWrapper } from "../FieldWrapper";
import { ADOPTION_OPTION_DEFAULTS, ADOPTION_OPTIONS, type FormData } from "@abrigo/contracts/adoption-form";
import type { FieldError } from "../useWizardForm";
import styles from "../WizardForm.module.css";
import * as SelectComponent from "@jaci/ui/Select";
import { FieldRadioGroup, FieldRadioOptions, FieldSelectOptions, FieldSelectTrigger } from "../FieldControls";

interface StepProps {
  formData: Partial<FormData>;
  errors: FieldError;
  updateField: (field: keyof FormData, value: string | number) => void;
}

export function Step3Adocao({ formData, errors, updateField }: StepProps) {
  return (
    <div className={styles.stepContent}>
      <FieldWrapper
        name="motivo"
        label="3.1. Por qual motivo decidiram ter um animalzinho?"
        required
        errors={errors}
      >
        <textarea
          id="motivo"
          value={formData.motivo || ""}
          onChange={(e) => updateField("motivo", e.target.value)}
          rows={2}
        />
      </FieldWrapper>

      <FieldWrapper
        name="animal_especifico"
        label="3.2. Animal específico? Se sim, qual nome?"
        errors={errors}
      >
        <input
          type="text"
          id="animal_especifico"
          value={formData.animal_especifico || ""}
          onChange={(e) => updateField("animal_especifico", e.target.value)}
        />
      </FieldWrapper>

      <div className={styles.subSection}>
        <h4>3.3. Preferências (Caso não tenha um específico)</h4>

        <FieldWrapper
          name="porte"
          label="3.3.1. Porte"
          required
          errors={errors}
        >
          <SelectComponent.Select
            value={formData.porte || ""}
            onValueChange={(val) => updateField("porte", val)}
          >
            <FieldSelectTrigger>
              <SelectComponent.SelectValue placeholder="Selecione" />
            </FieldSelectTrigger>
            <SelectComponent.SelectContent>
              <FieldSelectOptions options={ADOPTION_OPTIONS.porte} />
            </SelectComponent.SelectContent>
          </SelectComponent.Select>
        </FieldWrapper>

        <FieldWrapper name="sexo" label="3.3.2. Sexo" errors={errors}>
          <FieldRadioGroup
            value={formData.sexo || ADOPTION_OPTION_DEFAULTS.sexo}
            onValueChange={(val) => updateField("sexo", val)}
            className={styles.radioGroup}
          >
            <FieldRadioOptions options={ADOPTION_OPTIONS.sexo} />
          </FieldRadioGroup>
        </FieldWrapper>

        <FieldWrapper
          name="idade_animal"
          label="3.3.3. Idade"
          required
          errors={errors}
        >
          <SelectComponent.Select
            value={formData.idade_animal || ""}
            onValueChange={(val) => updateField("idade_animal", val)}
          >
            <FieldSelectTrigger>
              <SelectComponent.SelectValue placeholder="Selecione" />
            </FieldSelectTrigger>
            <SelectComponent.SelectContent>
              <FieldSelectOptions options={ADOPTION_OPTIONS.idade_animal} />
            </SelectComponent.SelectContent>
          </SelectComponent.Select>
        </FieldWrapper>

        <FieldWrapper
          name="personalidade"
          label="3.3.4. Personalidade"
          required
          errors={errors}
        >
          <SelectComponent.Select
            value={formData.personalidade || ""}
            onValueChange={(val) => updateField("personalidade", val)}
          >
            <FieldSelectTrigger>
              <SelectComponent.SelectValue placeholder="Selecione" />
            </FieldSelectTrigger>
            <SelectComponent.SelectContent>
              <FieldSelectOptions options={ADOPTION_OPTIONS.personalidade} />
            </SelectComponent.SelectContent>
          </SelectComponent.Select>
        </FieldWrapper>
      </div>

      <FieldWrapper
        name="atividade"
        label="3.3.5. Atividade principal do animal?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.atividade || ""}
          onValueChange={(val) => updateField("atividade", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.atividade} />
        </FieldRadioGroup>
      </FieldWrapper>
    </div>
  );
}
