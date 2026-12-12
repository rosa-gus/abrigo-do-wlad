import { z } from "zod";
import type { AdoptionFormVersion } from "./adoption-form";

export const adoptionStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type AdoptionStatus = z.infer<typeof adoptionStatusSchema>;

export interface AdoptionRequestSummary {
  revision?: string;
  id: string;
  nome_adotante?: string;
  telefone?: string;
  animal_especifico?: string;
  status?: AdoptionStatus;
  submittedAt?: string;
  expiresAt?: string;
}

export interface AdoptionRequest extends AdoptionRequestSummary {
  formVersion?: AdoptionFormVersion;
  originalExpiresAt?: string;
  decisionExpiresAt?: string;
  idade?: number | string;
  estado_civil?: string;
  profissao?: string;
  empresa?: string;
  endereco?: string;
  email?: string;
  redes_sociais?: string;
  qtd_adultos?: number | string;
  criancas?: string;
  renda_mensal?: string;
  acordo?: string;
  alergia?: string;
  motivo?: string;
  porte?: string;
  sexo?: string;
  idade_animal?: string;
  personalidade?: string;
  atividade?: string;
  responsavel?: string;
  horas_sozinho?: string;
  passeios?: string;
  tipo_moradia?: string;
  proprietario_permite?: string;
  detalhes_moradia?: string;
  moradores?: string;
  areas_frequentar?: string;
  periodos?: string;
  dormir?: string;
  acesso?: string;
  outros_animais?: string;
  castrados?: string;
  ja_teve?: string;
  destino_antigos?: string;
  veterinario?: string;
  racao?: string;
  coleira?: string;
  ciencia_adaptacao?: string;
  tempo_adaptacao?: string;
  adestrador?: string;
  motivo_nao_adestrar?: string;
  carro?: string;
  financeiro_vet?: string;
  vacinas?: string;
  gasto_mensal?: string;
  divulgacao?: string;
  noticias?: string;
  visitas?: string;
  fotos_adocao?: string;
  contribuicao?: string;
  compromisso_vida?: string;
  gravidez?: string;
  viagem?: string;
  mudanca_menor?: string;
  mudanca_longe?: string;
  separacao?: string;
  falecimento?: string;
  perder?: string;
  doenca?: string;
  morder?: string;
  destruicao?: string;
  xixi_errado?: string;
  enxoval?: string;
  devolucao?: string;
  termo_nao_repassar?: string;
  obs?: string;
}

export const ADOPTION_SUMMARY_FIELDS = ["id", "revision", "nome_adotante", "telefone", "animal_especifico", "status", "submittedAt", "expiresAt"] as const;
// Keep historical answers in the detail whitelist when the public form retires a field.
export const ADOPTION_DETAIL_FIELDS = [
  "nome_adotante", "idade", "estado_civil", "profissao", "empresa",
  "endereco", "telefone", "email", "redes_sociais", "qtd_adultos",
  "criancas", "renda_mensal", "acordo", "alergia", "motivo",
  "animal_especifico", "porte", "sexo", "idade_animal", "personalidade",
  "atividade", "responsavel", "horas_sozinho", "passeios", "tipo_moradia",
  "proprietario_permite", "detalhes_moradia", "moradores", "areas_frequentar", "periodos",
  "dormir", "acesso", "outros_animais", "castrados", "ja_teve",
  "destino_antigos", "veterinario", "racao", "coleira", "ciencia_adaptacao",
  "tempo_adaptacao", "adestrador", "motivo_nao_adestrar", "carro", "financeiro_vet",
  "vacinas", "gasto_mensal", "divulgacao", "noticias", "visitas",
  "fotos_adocao", "contribuicao", "compromisso_vida", "gravidez", "viagem",
  "mudanca_menor", "mudanca_longe", "separacao", "falecimento", "perder",
  "doenca", "morder", "destruicao", "xixi_errado", "enxoval",
  "devolucao", "termo_nao_repassar", "obs",
  "id", "revision", "status", "submittedAt", "expiresAt", "originalExpiresAt", "decisionExpiresAt", "formVersion",
] as const satisfies readonly (keyof AdoptionRequest)[];
