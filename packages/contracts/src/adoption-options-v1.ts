export interface AdoptionOption {
  value: string;
  label: string;
}

const yesNo = [
  { value: "Sim", label: "Sim" },
  { value: "Não", label: "Não" },
] as const;

const yesNoMaybe = [
  ...yesNo,
  { value: "Talvez", label: "Talvez" },
] as const;

// Values are part of the submission and storage contracts. Labels are for display.
export const ADOPTION_OPTIONS = {
  estado_civil: [
    { value: "Solteiro", label: "Solteiro (a)" },
    { value: "Casado/Uniao", label: "Casado (a) ou União Estável" },
    { value: "Separado", label: "Separado (a) ou divorciado (a)" },
    { value: "Viuvo", label: "Viúvo (a)" },
  ],
  acordo: yesNoMaybe,
  porte: [
    { value: "Nao Importa", label: "Não importa" },
    { value: "Mini", label: "Mini (até 4kgs)" },
    { value: "Pequeno", label: "Pequeno (5 a 10kgs)" },
    { value: "Pequeno Médio", label: "Pequeno para médio (11 a 14kgs)" },
    { value: "Medio", label: "Médio (15 a 20kgs)" },
    { value: "Grande", label: "Grande (mais de 21 kgs)" },
  ],
  sexo: [
    { value: "Fêmea", label: "Só fêmea" },
    { value: "Macho", label: "Só macho" },
    { value: "Não importa", label: "Não importa" },
  ],
  idade_animal: [
    { value: "Nao importa", label: "Não importa" },
    { value: "Filhote", label: "Filhote (4-11 meses)" },
    { value: "Adulto Jovem", label: "Adulto (1 a 5 anos)" },
    { value: "Adulto Maduro", label: "Adulto (6 a 9 anos)" },
    { value: "Idoso", label: "Idoso" },
  ],
  personalidade: [
    { value: "Brincalhao", label: "Brincalhão" },
    { value: "Super Ativo", label: "Super Ativo" },
    { value: "Independente", label: "Independente" },
    { value: "Carente", label: "Carente" },
    { value: "Grudinho", label: "Grudinho" },
    { value: "Para Correr", label: "Que possa correr comigo" },
  ],
  atividade: [
    { value: "Companhia", label: "Companhia" },
    { value: "Guarda", label: "Guarda" },
  ],
  tipo_moradia: [
    { value: "Propria", label: "Própria" },
    { value: "Alugada", label: "Alugada" },
  ],
  proprietario_permite: [
    { value: "Sim", label: "Sim" },
    { value: "Não", label: "Não" },
    { value: "Nao sei", label: "Não sei" },
    { value: "Nao aplica", label: "Minha casa é própria" },
  ],
  detalhes_moradia: [
    { value: "Casa quintal", label: "Casa com quintal" },
    { value: "Casa quintal compartilhado", label: "Casa com quintal Compartilhado" },
    { value: "Casa sem quintal", label: "Casa sem quintal" },
    { value: "Muros altos", label: "Casa com muros altos" },
    { value: "Com Telas", label: "Casa com Telas nas janelas" },
    { value: "Portao Fechado", label: "Telas no portão ou portão fechado" },
    { value: "Tudo fechado", label: "Não tenho muros/telas mas deixarei fechado" },
    { value: "Ap telas total", label: "Apartamento com telas em todas as janelas" },
    { value: "Ap telas parcial", label: "Apartamento com telas exceto basculantes" },
    { value: "Ap sem telas", label: "Apartamento sem telas e não colocarei" },
    { value: "Ap colocarei", label: "Apartamento sem telas mas colocarei" },
    { value: "Ap varanda fechada", label: "Apartamento com varanda fechada" },
    { value: "Ap varanda aberta", label: "Apartamento com varanda aberta" },
  ],
  acesso: [
    { value: "Total", label: "Acesso total" },
    { value: "Parcial", label: "Acesso total exceto alguns cômodos" },
    { value: "Restrito", label: "Somente varanda/quintal" },
    { value: "Outro", label: "Outro" },
  ],
  coleira: yesNoMaybe,
  ciencia_adaptacao: yesNoMaybe,
  adestrador: yesNo,
  motivo_nao_adestrar: [
    { value: "Nao se aplica", label: "Não se aplica (contratarei)" },
    { value: "Eu ensinarei", label: "Eu mesmo ensinarei" },
    { value: "Muito caro", label: "É muito caro" },
    { value: "Nao acredito", label: "Não acredito em adestramento" },
    { value: "Outro", label: "Outro" },
  ],
  carro: yesNo,
  financeiro_vet: [
    { value: "Sim", label: "Sim, com certeza" },
    { value: "Nao", label: "Não, no momento não posso ter gastos extras" },
    { value: "Plano", label: "Sim, porque contratarei plano de saúde" },
    { value: "Publico", label: "Sim, levarei em hospital público" },
    { value: "Outro", label: "Outro" },
  ],
  vacinas: yesNoMaybe,
  gasto_mensal: [
    { value: "100-150", label: "entre 100,00 e 150,00" },
    { value: "150-250", label: "entre 150,00 e 250,00" },
    { value: "250-300", label: "entre 250 e 300,00" },
    { value: "acima 300", label: "acima de 300,00" },
    { value: "Outro", label: "Outro" },
  ],
  noticias: yesNoMaybe,
  visitas: yesNo,
  fotos_adocao: yesNo,
  contribuicao: yesNo,
  compromisso_vida: yesNoMaybe,
  termo_nao_repassar: yesNo,
} as const satisfies Record<string, readonly AdoptionOption[]>;

type AdoptionOptionDefaults = {
  [Field in keyof typeof ADOPTION_OPTIONS]?: (typeof ADOPTION_OPTIONS)[Field][number]["value"];
};

export const ADOPTION_OPTION_DEFAULTS = {
  sexo: "Não importa",
  proprietario_permite: "Nao aplica",
} as const satisfies AdoptionOptionDefaults;
