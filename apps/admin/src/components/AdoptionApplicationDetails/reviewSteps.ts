import { ADOPTION_FORM_VERSIONS, LEGACY_ADOPTION_FORM_VERSION, resolveAdoptionFormVersion, type AdoptionFormVersion, type AdoptionOption } from "@abrigo/contracts/adoption-form";
import type { LucideIcon } from "lucide-react";
import {
  CheckCircle,
  Dog,
  FileText,
  HelpCircle,
  Home,
  MessageCircleQuestion,
  ShieldCheck,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import type { AdoptionRequest } from "../../types/adoptions";
interface AdoptionField {
  key: keyof AdoptionRequest;
  label: string;
  number?: string;
  options?: readonly AdoptionOption[];
}

const { options: reviewChoices } = ADOPTION_FORM_VERSIONS[LEGACY_ADOPTION_FORM_VERSION];
type ReviewStepId = (typeof ADOPTION_FORM_VERSIONS)[AdoptionFormVersion]["steps"][number]["id"];

export interface AdoptionReviewStep {
  id: string;
  label: string;
  icon: LucideIcon;
  fields: readonly AdoptionField[];
}

const REVIEW_SECTIONS: Record<ReviewStepId, Pick<AdoptionReviewStep, "icon" | "fields">> = {
  "dados-pessoais": {
    icon: User,
    fields: [
      { key: "nome_adotante", label: "Nome do adotante" },
      { key: "idade", label: "Idade" },
      { key: "estado_civil", label: "Estado Civil" },
      { key: "profissao", label: "Profissão" },
      { key: "empresa", label: "Empresa onde trabalha" },
      { key: "endereco", label: "Endereço completo" },
      { key: "telefone", label: "Telefone (WhatsApp)" },
      { key: "email", label: "E-mail" },
      { key: "redes_sociais", label: "Perfil em redes sociais" },
    ],
  },
  "familia": {
    icon: Users,
    fields: [
      { key: "qtd_adultos", label: "Quantos adultos na casa?" },
      { key: "criancas", label: "Quantas crianças? Quais idades?" },
      { key: "renda_mensal", label: "Renda mensal da família" },
      { key: "acordo", label: "Todos estão de acordo com a adoção?" },
      { key: "alergia", label: "Há alergia ou resistência a animais?" },
    ],
  },
  "adocao": {
    icon: Dog,
    fields: [
      { key: "motivo", label: "Motivo da adoção" },
      { key: "animal_especifico", label: "Animal específico" },
      { key: "porte", label: "Porte", options: reviewChoices.porte },
      { key: "sexo", label: "Sexo", options: reviewChoices.sexo },
      { key: "idade_animal", label: "Idade", options: reviewChoices.idade_animal },
      { key: "personalidade", label: "Personalidade", options: reviewChoices.personalidade },
      { key: "atividade", label: "Atividade principal", options: reviewChoices.atividade },
    ],
  },
  "moradia": {
    icon: Home,
    fields: [
      { key: "responsavel", label: "Principal responsável" },
      { key: "horas_sozinho", label: "Horas sozinho por dia" },
      { key: "passeios", label: "Rotina de passeios" },
      { key: "tipo_moradia", label: "Tipo de moradia" },
      { key: "proprietario_permite", label: "Proprietário permite animais?" },
      { key: "detalhes_moradia", label: "Detalhes da moradia" },
      { key: "moradores", label: "Quem mora na residência?" },
      { key: "areas_frequentar", label: "Áreas que poderá frequentar" },
      { key: "periodos", label: "Períodos de acesso" },
      { key: "dormir", label: "Onde irá dormir?" },
      { key: "acesso", label: "Acesso aos cômodos" },
    ],
  },
  "historico": {
    icon: Stethoscope,
    fields: [
      { key: "outros_animais", label: "Tem outros animais?" },
      { key: "castrados", label: "Estão castrados?" },
      { key: "ja_teve", label: "Já teve outros animais?" },
      { key: "destino_antigos", label: "Destino dos animais anteriores" },
      { key: "veterinario", label: "Veterinário ou clínica" },
      { key: "racao", label: "Ração pretendida" },
    ],
  },
  "responsabilidades": {
    icon: ShieldCheck,
    fields: [
      { key: "coleira", label: "Coleira de identificação" },
      { key: "ciencia_adaptacao", label: "Ciência da adaptação" },
      { key: "tempo_adaptacao", label: "Tempo esperado de adaptação" },
      { key: "adestrador", label: "Contrataria adestrador?" },
      { key: "motivo_nao_adestrar", label: "Motivo para não contratar" },
      { key: "carro", label: "Possui carro?" },
      { key: "financeiro_vet", label: "Emergência veterinária" },
      { key: "vacinas", label: "Vacinação e vermífugo" },
      { key: "gasto_mensal", label: "Previsão de gasto mensal" },
    ],
  },
  "termos": {
    icon: FileText,
    fields: [
      { key: "divulgacao", label: "Onde viu a divulgação?" },
      { key: "noticias", label: "Aceita mandar notícias?" },
      { key: "visitas", label: "Aceita visitas do protetor?" },
      { key: "fotos_adocao", label: "Permite fotos da adoção?" },
      { key: "contribuicao", label: "Concorda com a taxa de adoção?" },
      { key: "compromisso_vida", label: "Preparado para o compromisso?" },
    ],
  },
  "hipoteticas": {
    icon: HelpCircle,
    fields: [
      { key: "gravidez", label: "Alguém engravidar?" },
      { key: "viagem", label: "A família viajar?" },
      { key: "mudanca_menor", label: "Mudança para casa menor?" },
      { key: "mudanca_longe", label: "Mudança de cidade ou país?" },
      { key: "separacao", label: "Separação do casal?" },
      { key: "falecimento", label: "Falecimento do responsável?" },
    ],
  },
  "situacoes": {
    icon: MessageCircleQuestion,
    fields: [
      { key: "perder", label: "Se perdesse?" },
      { key: "doenca", label: "Adoecesse ou sofresse acidente?" },
      { key: "morder", label: "Mordesse alguém?" },
      { key: "destruicao", label: "Destruísse objetos de valor?" },
      { key: "xixi_errado", label: "Fizesse necessidades no lugar errado?" },
    ],
  },
  "finalizacao": {
    icon: CheckCircle,
    fields: [
      { key: "enxoval", label: "O que comprará para recebê-lo?" },
      { key: "devolucao", label: "Em que condição devolveria o animal?" },
      { key: "termo_nao_repassar", label: "Concorda em não repassar?" },
      { key: "obs", label: "Observações" },
    ],
  },
};

function buildReviewSteps(version: AdoptionFormVersion): readonly AdoptionReviewStep[] {
  const { steps, questionNumbers } = ADOPTION_FORM_VERSIONS[version];

  return steps.map(({ id, label, schema }) => {
    const { icon, fields } = REVIEW_SECTIONS[id];
    const fieldsByKey = new Map<string, AdoptionField>(fields.map((field) => [field.key, field]));

    return {
      id,
      label,
      icon,
      fields: Object.keys(schema.shape).flatMap((key) => {
        const field = fieldsByKey.get(key);
        return field ? [{ ...field, number: questionNumbers[key] }] : [];
      }),
    };
  });
}

const reviewStepsByVersion: Record<AdoptionFormVersion, readonly AdoptionReviewStep[]> = {
  1: buildReviewSteps(1),
  2: buildReviewSteps(2),
};

export function getAdoptionReviewSteps(
  application?: Pick<AdoptionRequest, "formVersion" | "tipo_moradia" | "adestrador">,
): readonly AdoptionReviewStep[] {
  const version = resolveAdoptionFormVersion(application?.formVersion) ?? LEGACY_ADOPTION_FORM_VERSION;
  const steps = reviewStepsByVersion[version];
  if (version !== 2) return steps;

  const { isQuestionApplicable } = ADOPTION_FORM_VERSIONS[version];
  return steps.map((step) => ({
    ...step,
    fields: step.fields.filter(({ key }) => isQuestionApplicable(key, application)),
  }));
}
