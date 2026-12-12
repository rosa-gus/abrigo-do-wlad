import { FieldWrapper } from "../FieldWrapper";
import type { WizardStepProps } from "../useWizardForm";
import { QuestionFields } from "../QuestionFields";
import styles from "../WizardForm.module.css";

export function Step1DadosPessoais(props: WizardStepProps) {
  const { formData, errors, updateField } = props;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "");
    if (value.length > 11) value = value.slice(0, 11);
    value = value.replace(/^(\d{2})(\d)/g, "($1) $2");
    value = value.replace(/(\d)(\d{4})$/, "$1-$2");
    updateField("telefone", value);
  };

  return (
    <div className={styles.stepContent}>
      <QuestionFields
        {...props}
        questions={[
          {
            name: "nome_adotante",
            type: "text",
            label: "1.1. Nome do adotante",
            required: true,
            autoComplete: "name",
            placeholder: "Seu nome completo",
          },
        ]}
      />

      <div className={styles.fieldRow}>
        <QuestionFields
          {...props}
          questions={[
            {
              name: "idade",
              type: "number",
              label: "1.2. Idade",
              required: true,
              placeholder: "Sua idade",
              min: 18,
            },
            { name: "estado_civil", type: "select", label: "1.3. Estado Civil", required: true },
          ]}
        />
      </div>

      <div className={styles.fieldRow}>
        <QuestionFields
          {...props}
          questions={[
            {
              name: "profissao",
              type: "text",
              label: "1.4. Profissão",
              required: true,
              autoComplete: "organization-title",
            },
            {
              name: "empresa",
              type: "text",
              label: "1.5. Empresa onde trabalha",
              required: true,
              autoComplete: "organization",
            },
          ]}
        />
      </div>

      <QuestionFields
        {...props}
        questions={[
          {
            name: "endereco",
            type: "text",
            label: "1.6. Endereço completo (com bairro e cidade)",
            required: true,
            autoComplete: "street-address",
            placeholder: "Rua, Número, Bairro, Cidade...",
          },
        ]}
      />

      <div className={styles.fieldRow}>
        <FieldWrapper
          name="telefone"
          label="1.7. Telefone (WhatsApp)"
          required
          errors={errors}
        >
          <input
            type="tel"
            id="telefone"
            inputMode="tel"
            autoComplete="tel"
            value={formData.telefone || ""}
            onChange={handlePhoneChange}
            aria-invalid={errors.telefone ? true : undefined}
            aria-describedby={errors.telefone ? "telefone-error" : undefined}
            placeholder="(XX) XXXXX-XXXX"
            maxLength={15}
          />
        </FieldWrapper>

        <QuestionFields
          {...props}
          questions={[
            { name: "email", type: "email", label: "1.8. E-mail", required: true, autoComplete: "email" },
          ]}
        />
      </div>

      <QuestionFields
        {...props}
        questions={[
          {
            name: "redes_sociais",
            type: "text",
            label: "1.9. Perfil(s) em redes sociais",
            required: true,
            placeholder: "Instagram / Facebook",
          },
        ]}
      />
    </div>
  );
}
