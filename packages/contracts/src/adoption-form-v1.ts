import { z } from "zod";
import { numberAdoptionQuestions } from "./adoption-question-numbers";

import { ADOPTION_OPTION_DEFAULTS, ADOPTION_OPTIONS, type AdoptionOption } from "./adoption-options-v1";

export { ADOPTION_OPTION_DEFAULTS, ADOPTION_OPTIONS, type AdoptionOption } from "./adoption-options-v1";

function hasAdoptionOption(options: readonly AdoptionOption[], value: string): boolean {
  return options.some((option) => option.value === value);
}

export function requiresOwnerPermission(tipoMoradia: unknown): boolean {
  return typeof tipoMoradia === "string" && tipoMoradia.trim() === "Alugada";
}

export function requiresTrainingReason(adestrador: unknown): boolean {
  return typeof adestrador === "string" && adestrador.trim() === "Não";
}

export function isAdoptionQuestionApplicable(
  field: string,
  answers?: { tipo_moradia?: unknown; adestrador?: unknown },
): boolean {
  if (field === "proprietario_permite") return requiresOwnerPermission(answers?.tipo_moradia);
  if (field === "motivo_nao_adestrar") return requiresTrainingReason(answers?.adestrador);
  return true;
}

interface HousingAnswers {
  tipo_moradia: string;
  proprietario_permite?: string;
}

interface TrainingAnswers {
  adestrador: string;
  motivo_nao_adestrar?: string;
}

function checkOwnerPermission(answers: HousingAnswers, context: z.RefinementCtx) {
  if (requiresOwnerPermission(answers.tipo_moradia) &&
    !ADOPTION_OPTIONS.proprietario_permite.some(({ value }) => value === answers.proprietario_permite)) {
    context.addIssue({
      code: "custom",
      path: ["proprietario_permite"],
      message: "Informe se o proprietário permite animais.",
    });
  }
}

function checkTrainingReason(answers: TrainingAnswers, context: z.RefinementCtx) {
  if (requiresTrainingReason(answers.adestrador) &&
    !ADOPTION_OPTIONS.motivo_nao_adestrar.some(({ value }) => value === answers.motivo_nao_adestrar)) {
    context.addIssue({
      code: "custom",
      path: ["motivo_nao_adestrar"],
      message: "Informe por que não contrataria um adestrador.",
    });
  }
}

function withoutInapplicableOwnerPermission<T extends HousingAnswers>(answers: T): T {
  if (requiresOwnerPermission(answers.tipo_moradia)) return answers;
  const result = { ...answers };
  delete result.proprietario_permite;
  return result;
}

function withoutInapplicableTrainingReason<T extends TrainingAnswers>(answers: T): T {
  if (requiresTrainingReason(answers.adestrador)) return answers;
  const result = { ...answers };
  delete result.motivo_nao_adestrar;
  return result;
}

const ALLOWED_SOCIAL_DOMAINS = [
  "instagram.com",
  "tiktok.com",
  "youtube.com",
  "facebook.com",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "t.me", // telegram
  "wa.me", // whatsapp
  "whatsapp.com",
  "pinterest.com",
  "reddit.com",
  "medium.com",
  "blogspot.com",
  "behance.net",
  "flickr.com",
];

const numericInput = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? Number(value) : value;

export const step1Schema = z.object({
  nome_adotante: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe o nome." : "Nome inválido.",
    })
    .trim()
    .min(3, { message: "Nome deve ter pelo menos 3 caracteres." }),
  idade: z.preprocess(numericInput,
    z.number({
      error: (issue) =>
        issue.input === undefined ? "Informe a sua idade." : "Idade inválida.",
    })
    .int("Informe um número inteiro.")
    .min(18, "Deve ter pelo menos 18 anos")
  ),
  estado_civil: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Selecione o estado civil."
          : "Estado civil inválido.",
    })
    .trim()
    .min(1, "Selecione o estado civil")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.estado_civil, value), "Selecione uma opção válida."),
  profissao: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe sua profissão."
          : "Profissão inválida.",
    })
    .trim()
    .min(2, "Informe sua profissão"),
  empresa: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe a empresa." : "Empresa inválida.",
    })
    .trim()
    .min(2, "Informe a empresa"),
  endereco: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe o endereço completo."
          : "Endereço inválido.",
    })
    .trim()
    .min(5, "Informe o endereço completo"),
  telefone: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe o telefone."
          : "Telefone inválido.",
    })
    .trim()
    .regex(/^(?:\([1-9]\d\)|[1-9]\d)\s?\d{4,5}-?\d{4}$/, "Informe um telefone válido com DDD."),
  email: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe o e-mail." : "E-mail inválido.",
    })
    .trim()
    .email("E-mail inválido"),
  redes_sociais: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe ao menos uma rede social."
          : "Rede social inválida.",
    })
    .trim()
    .min(2, "Informe ao menos uma rede social")
    .refine(
      (val) => {
        const items = val
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (items.length === 0) return false;

        const handleRegex = /^@?[A-Za-z0-9._-]{1,30}$/;

        const normalize = (str: string) => {
          // remove surrounding angle brackets and common trailing punctuation
          let t = str.replace(/^<|>$/g, "").trim();
          t = t.replace(/[.,;:)]*$/g, "");
          return t;
        };

        return items.every((raw) => {
          const s = normalize(raw);

          // accept simple handles like @usuario or usuario
          if (handleRegex.test(s)) return true;

          try {
            const input = s.startsWith("//")
              ? `https:${s}`
              : s.includes("://")
                ? s
                : `https://${s}`;
            const url = new URL(input);
            if (!["http:", "https:"].includes(url.protocol)) return false;
            const host = url.hostname.toLowerCase().replace(/^www\./, "");

            // whitelist match
            if (
              ALLOWED_SOCIAL_DOMAINS.some(
                (d) => host === d || host.endsWith(`.${d}`),
              )
            ) {
              return true;
            }

            // permissive fallback: accept any valid URL with a hostname that
            // looks like a domain (contains a dot). This avoids blocking
            // valid personal pages or uncommon domains while keeping a
            // whitelist as preferred.
            if (host.includes(".")) return true;

            return false;
          } catch {
            return false;
          }
        });
      },
      {
        message:
          "Insira URLs válidas de redes sociais (ex.: instagram.com, tiktok.com). Separe múltiplas por vírgula.",
      },
    ),
});

export const step2Schema = z.object({
  qtd_adultos: z.preprocess(numericInput,
    z.number({
      error: (issue) =>
        issue.input === undefined
          ? "Informe a quantidade de adultos."
          : "Quantidade inválida.",
    })
    .int("Informe um número inteiro.")
    .min(1, "Informe a quantidade de adultos")
  ),
  criancas: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe sobre crianças na casa."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe sobre crianças na casa"),
  renda_mensal: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe a renda mensal."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe a renda mensal"),
  acordo: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.acordo, value), "Selecione uma opção válida."),
  alergia: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda sobre alergias."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Responda sobre alergias"),
});

export const step3Schema = z.object({
  motivo: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Descreva o motivo." : "Valor inválido.",
    })
    .trim()
    .min(5, "Descreva o motivo"),
  animal_especifico: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string({
        error: (issue) =>
          issue.input === undefined ? "Informe o animal." : "Valor inválido.",
      })
      .trim()
    .min(1, "Informe o animal")
      .optional(),
  ),
  porte: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione o porte." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione o porte")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.porte, value), "Selecione uma opção válida."),
  sexo: z.string().trim().default(ADOPTION_OPTION_DEFAULTS.sexo)
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.sexo, value), "Selecione uma opção válida."),
  idade_animal: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione a idade." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione a idade")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.idade_animal, value), "Selecione uma opção válida."),
  personalidade: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Selecione a personalidade."
          : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione a personalidade")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.personalidade, value), "Selecione uma opção válida."),
  atividade: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Selecione a atividade."
          : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione a atividade")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.atividade, value), "Selecione uma opção válida."),
});

export const step4Schema = z.object({
  responsavel: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe o responsável."
          : "Valor inválido.",
    })
    .trim()
    .min(2, "Informe o responsável"),
  horas_sozinho: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe as horas." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe as horas"),
  passeios: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe sobre passeios."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe sobre passeios"),
  tipo_moradia: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Selecione o tipo de moradia."
          : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione o tipo de moradia")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.tipo_moradia, value), "Selecione uma opção válida."),
  proprietario_permite: z.string().trim().optional(),
  detalhes_moradia: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Selecione os detalhes."
          : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione os detalhes")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.detalhes_moradia, value), "Selecione uma opção válida."),
  moradores: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe os moradores." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe os moradores"),
  areas_frequentar: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe as áreas." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe as áreas"),
  periodos: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe os períodos." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe os períodos"),
  dormir: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe onde o animal dormirá."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe onde o animal dormirá"),
  acesso: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione o acesso." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione o acesso")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.acesso, value), "Selecione uma opção válida."),
}).superRefine(checkOwnerPermission).overwrite(withoutInapplicableOwnerPermission);

export const step5Schema = z.object({
  outros_animais: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda sobre outros animais."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Responda sobre outros animais"),
  castrados: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda sobre castração."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Responda sobre castração"),
  ja_teve: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda sobre animais anteriores."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Responda sobre animais anteriores"),
  destino_antigos: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda sobre os animais anteriores."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Responda sobre os animais anteriores"),
  veterinario: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Informe o veterinário."
          : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe o veterinário"),
  racao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe a ração." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe a ração"),
});

export const step6Schema = z.object({
  coleira: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.coleira, value), "Selecione uma opção válida."),
  ciencia_adaptacao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.ciencia_adaptacao, value), "Selecione uma opção válida."),
  tempo_adaptacao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe o tempo." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe o tempo"),
  adestrador: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.adestrador, value), "Selecione uma opção válida."),
  motivo_nao_adestrar: z.string().trim().optional(),
  carro: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.carro, value), "Selecione uma opção válida."),
  financeiro_vet: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.financeiro_vet, value), "Selecione uma opção válida."),
  vacinas: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.vacinas, value), "Selecione uma opção válida."),
  gasto_mensal: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.gasto_mensal, value), "Selecione uma opção válida."),
}).superRefine(checkTrainingReason).overwrite(withoutInapplicableTrainingReason);

export const step7Schema = z.object({
  divulgacao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Informe onde viu." : "Valor inválido.",
    })
    .trim()
    .min(1, "Informe onde viu"),
  noticias: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.noticias, value), "Selecione uma opção válida."),
  visitas: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.visitas, value), "Selecione uma opção válida."),
  fotos_adocao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.fotos_adocao, value), "Selecione uma opção válida."),
  contribuicao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.contribuicao, value), "Selecione uma opção válida."),
  compromisso_vida: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.compromisso_vida, value), "Selecione uma opção válida."),
});

export const step8Schema = z.object({
  gravidez: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
  viagem: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
  mudanca_menor: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
  mudanca_longe: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
  separacao: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
  falecimento: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Responda com detalhes."
          : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda com detalhes"),
});

export const step9Schema = z.object({
  perder: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  doenca: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  morder: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  destruicao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  xixi_errado: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
});

export const step10Schema = z.object({
  enxoval: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  devolucao: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Responda a questão." : "Valor inválido.",
    })
    .trim()
    .min(3, "Responda a questão"),
  obs: z.string().trim().optional(),
  termo_nao_repassar: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Selecione uma opção." : "Opção inválida.",
    })
    .trim()
    .min(1, "Selecione uma opção")
    .refine((value) => hasAdoptionOption(ADOPTION_OPTIONS.termo_nao_repassar, value), "Selecione uma opção válida."),
});

export const ADOPTION_STEPS = [
  { id: "dados-pessoais", label: "Dados Pessoais", schema: step1Schema },
  { id: "familia", label: "Família e Renda", schema: step2Schema },
  { id: "adocao", label: "Sobre a Adoção", schema: step3Schema },
  { id: "moradia", label: "Rotina e Moradia", schema: step4Schema },
  { id: "historico", label: "Histórico e Veterinário", schema: step5Schema },
  { id: "responsabilidades", label: "Responsabilidades", schema: step6Schema },
  { id: "termos", label: "Termos Finais", schema: step7Schema },
  { id: "hipoteticas", label: "O que acontecerá se...", schema: step8Schema },
  { id: "situacoes", label: "O que faria se o animal...", schema: step9Schema },
  { id: "finalizacao", label: "Finalização", schema: step10Schema },
] as const;

export type AdoptionStepId = (typeof ADOPTION_STEPS)[number]["id"];
export const stepSchemas = ADOPTION_STEPS.map(({ schema }) => schema);

type UnionToIntersection<T> =
  (T extends unknown ? (value: T) => void : never) extends (value: infer Intersection) => void
    ? Intersection
    : never;

type AdoptionFormShape = UnionToIntersection<(typeof stepSchemas)[number]["shape"]>;
const adoptionFormShape = Object.assign({}, ...stepSchemas.map(({ shape }) => shape)) as AdoptionFormShape;
type QuestionId = keyof AdoptionFormShape | "preferencias";

const questionParents = {
  porte: "preferencias",
  sexo: "preferencias",
  idade_animal: "preferencias",
  personalidade: "preferencias",
  atividade: "preferencias",
  proprietario_permite: "tipo_moradia",
} as const satisfies Partial<Record<QuestionId, QuestionId>>;

export const ADOPTION_QUESTION_NUMBERS = numberAdoptionQuestions(ADOPTION_STEPS, questionParents);

// The complete submission uses the same cross-field checks as each step.
export const adoptionFormSchema = z.object(adoptionFormShape)
  .superRefine(checkOwnerPermission)
  .superRefine(checkTrainingReason)
  .overwrite(withoutInapplicableOwnerPermission)
  .overwrite(withoutInapplicableTrainingReason);

export const fullFormSchema = adoptionFormSchema.safeExtend({ captchaToken: z.string().trim() });

export type FormData = z.infer<typeof fullFormSchema>;

export type Step1Data = z.infer<typeof step1Schema>;
export type Step2Data = z.infer<typeof step2Schema>;
export type Step3Data = z.infer<typeof step3Schema>;
export type Step4Data = z.infer<typeof step4Schema>;
export type Step5Data = z.infer<typeof step5Schema>;
export type Step6Data = z.infer<typeof step6Schema>;
export type Step7Data = z.infer<typeof step7Schema>;
export type Step8Data = z.infer<typeof step8Schema>;
export type Step9Data = z.infer<typeof step9Schema>;
export type Step10Data = z.infer<typeof step10Schema>;
