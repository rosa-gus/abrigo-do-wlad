import { FieldWrapper } from "../FieldWrapper";
import { ADOPTION_OPTIONS, type FormData } from "@abrigo/contracts/adoption-form";
import type { FieldError } from "../useWizardForm";
import styles from "../WizardForm.module.css";
import { FieldRadioGroup, FieldRadioOptions } from "../FieldControls";

interface StepProps {
  formData: Partial<FormData>;
  errors: FieldError;
  updateField: (field: keyof FormData, value: string | number) => void;
}

export function Step7Termos({ formData, errors, updateField }: StepProps) {
  return (
    <div className={styles.stepContent}>
      <FieldWrapper
        name="divulgacao"
        label="7.1. Onde viu a divulgação? (Qual perfil?)"
        required
        errors={errors}
      >
        <input
          type="text"
          id="divulgacao"
          value={formData.divulgacao || ""}
          onChange={(e) => updateField("divulgacao", e.target.value)}
        />
      </FieldWrapper>

      <FieldWrapper
        name="noticias"
        label="7.2. Aceita mandar notícias (fotos/vídeos)?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.noticias || ""}
          onValueChange={(val) => updateField("noticias", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.noticias} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="visitas"
        label="7.3. Aceita visitas do protetor?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.visitas || ""}
          onValueChange={(val) => updateField("visitas", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.visitas} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="fotos_adocao"
        label="7.4. Permite divulgarmos fotos da adoção?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.fotos_adocao || ""}
          onValueChange={(val) => updateField("fotos_adocao", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.fotos_adocao} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="contribuicao"
        label="7.5. Concorda com a taxa de adoção informada pelo protetor?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.contribuicao || ""}
          onValueChange={(val) => updateField("contribuicao", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.contribuicao} />
        </FieldRadioGroup>
      </FieldWrapper>

      <FieldWrapper
        name="compromisso_vida"
        label="7.6. Ciente que vivem 15+ anos? Preparado?"
        required
        errors={errors}
      >
        <FieldRadioGroup
          value={formData.compromisso_vida || ""}
          onValueChange={(val) => updateField("compromisso_vida", val)}
          className={styles.radioGroup}
        >
          <FieldRadioOptions options={ADOPTION_OPTIONS.compromisso_vida} />
        </FieldRadioGroup>
      </FieldWrapper>
    </div>
  );
}
