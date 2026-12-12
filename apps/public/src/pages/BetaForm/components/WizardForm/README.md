# WizardForm

> ⚠️ **ATENÇÃO:** Essa é uma alternativa ao formulário tradicional (Google Forms) e ainda está em **Beta**. O principal objetivo é **reduzir a carga cognitiva** do usuário, dividindo o formulário extenso em etapas menores e evitando que ele desista no meio do caminho.

## Visão Geral

O `WizardForm` é um formulário multi-step (wizard) para o **processo de entrevista de adoção** do Abrigo do Wlad. Ele guia o adotante por **10 etapas** com validação por step, barra de progresso visual e envio via **API própria**.

### Fluxo do Usuário

```
4 Avisos Iniciais → Step 1 → Step 2 → ... → Step 10 → Envio (API) → Tela de Sucesso
```

1. O usuário navega por quatro avisos sobre compromisso, processo, responsáveis
   e taxa de adoção e confirma que está ciente para prosseguir.
2. Avança pelas 10 etapas, podendo navegar para steps anteriores já preenchidos.
3. No último step, envia o formulário com verificação automática pelo reCAPTCHA v3.
4. Recebe uma tela de confirmação de envio.

Em `npm run dev:public`, o reCAPTCHA é dispensado e o webhook usa o destinatário
de testes. Builds e preview mantêm a verificação. Veja o [guia público](../../../../../README.md).

---

## Estrutura de Arquivos

```
WizardForm/
├── index.tsx                 # Componente principal do wizard
├── useWizardForm.ts          # Hook com lógica de navegação, estado e validação
├── schema.ts                 # Schemas Zod para validação de cada step
├── FieldWrapper.tsx           # Wrapper reutilizável para campos com label e erro
├── WizardForm.module.css     # Estilos (CSS Modules)
├── README.md                 # Esta documentação
└── steps/
    ├── index.ts              # Barrel file (re-exporta os steps)
    ├── Step1DadosPessoais.tsx # Etapa 1: Dados pessoais do adotante
    ...
    └── Step10Finalizacao.tsx  # Etapa 10: Enxoval, termo, observações
```

---

## Componentes

### `WizardForm` (index.tsx)

Componente principal que orquestra todo o fluxo do wizard.

**Responsabilidades:**

- Renderiza os **quatro avisos** iniciais, fora da contagem das etapas do
  formulário.
- Exibe a **barra de progresso** e os **indicadores de step** com tooltips.
- Seleciona o componente e a descrição da etapa pelo ID em `STEP_VIEWS`.
- Envia os dados para a API (`POST /api/adoption/create`).
- Suporta **pré-preenchimento** do nome do pet via query param `?pet=Nome`.
- Integra reCAPTCHA para evitar spam.

**Integrações:**

- `react-router` — leitura de search params (`?pet=`)
- `lucide-react` — ícones
- Componentes UI internos: `Card`, `Button`, `Badge`, `Tooltip`

---

### `useWizardForm`

Hook customizado que encapsula toda a lógica de estado e navegação do wizard.

**Retorno:**

| Propriedade           | Tipo                                                       | Descrição                                      |
| --------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| `currentStep`         | `number`                                                   | Índice do step atual (0-indexed)               |
| `totalSteps`          | `number`                                                   | Quantidade total de steps (10)                 |
| `isFirstStep`         | `boolean`                                                  | Se está no primeiro step                       |
| `isLastStep`          | `boolean`                                                  | Se está no último step                         |
| `progress`            | `number`                                                   | Percentual de progresso (0-100)                |
| `formData`            | `DraftAnswers`                                             | Respostas parciais antes da validação           |
| `errors`              | `FieldError`                                               | Erros de validação por campo                   |
| `updateField`         | `(field: AnswerField, value: string \| number) => void`    | Atualiza um campo e limpa seu erro             |
| `nextStep`            | `() => void`                                               | Avança para o próximo step (valida antes)      |
| `prevStep`            | `() => void`                                               | Volta para o step anterior                     |
| `goToStep`            | `(step: number) => void`                                   | Navega para um step específico (só anteriores) |
| `validateCurrentStep` | `() => boolean`                                            | Valida os campos do step atual via Zod         |
| `setErrors`           | `React.Dispatch<...>`                                      | Setter direto dos erros (uso avançado)         |

**Ordem e títulos das etapas em `ADOPTION_STEPS`**

| #   | Título                     |
| --- | -------------------------- |
| 1   | Dados Pessoais             |
| 2   | Família e Renda            |
| 3   | Sobre a Adoção             |
| 4   | Rotina e Moradia           |
| 5   | Histórico e Veterinário    |
| 6   | Responsabilidades          |
| 7   | Termos Finais              |
| 8   | O que acontecerá se...     |
| 9   | O que faria se o animal... |
| 10  | Finalização                |

---

### `schema.ts`

Reexporta o contrato compartilhado `@abrigo/contracts/adoption-form`. Os schemas [Zod](https://zod.dev/) são usados pelo wizard e pelo Worker.

**Exports principais:**

| Export           | Descrição                                                        |
| ---------------- | ---------------------------------------------------------------- |
| `step1Schema`    | Validação do Step 1 (nome, idade, estado civil, profissão, etc.) |
| `step2Schema`    | Validação do Step 2 (adultos, crianças, renda, acordo, alergia)  |
| `step3Schema`    | Validação do Step 3 (motivo, animal, porte, sexo, etc.)          |
| `step4Schema`    | Validação do Step 4 (moradia, rotina, áreas, etc.)               |
| `step5Schema`    | Validação do Step 5 (histórico com animais, veterinário, ração)  |
| `step6Schema`    | Validação do Step 6 (coleira, adestrador, gastos, vacinas)       |
| `step7Schema`    | Validação do Step 7 (divulgação, visitas, compromisso)           |
| `step8Schema`    | Validação do Step 8 (cenários hipotéticos de vida)               |
| `step9Schema`    | Validação do Step 9 (cenários de comportamento do animal)        |
| `step10Schema`   | Validação do Step 10 (enxoval, devolução, termo, observações)    |
| `ADOPTION_STEPS` | IDs, títulos e schemas na ordem usada pelo wizard e pelo painel |
| `stepSchemas`    | Schemas de cada etapa derivados de `ADOPTION_STEPS`              |
| `fullFormSchema` | Schema completo mesclando todos os steps                         |
| `FormData`       | Tipo TypeScript inferido do `fullFormSchema`                     |
| `Step1Data`, ... | Tipos individuais inferidos de cada step schema                  |

**Exemplo de schema (Step 1):**

```ts
export const step1Schema = z.object({
  nome_adotante: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  idade: z.coerce.number().min(18, "Deve ter pelo menos 18 anos"),
  estado_civil: z.string().min(1, "Selecione o estado civil"),
  // ...
});
```

---

### `FieldWrapper` (FieldWrapper.tsx)

Componente wrapper reutilizável que padroniza a renderização de campos do formulário.

**Props:**

| Prop       | Tipo              | Obrigatório | Descrição                                  |
| ---------- | ----------------- | ----------- | ------------------------------------------ |
| `name`     | `string`          | ✅          | Nome do campo (chave em `FormData`)        |
| `label`    | `string`          | ✅          | Texto do label                             |
| `required` | `boolean`         | ❌          | Exibe asterisco vermelho (padrão: `false`) |
| `errors`   | `FieldError`      | ✅          | Objeto de erros para exibir mensagem       |
| `children` | `React.ReactNode` | ✅          | Input, Select, RadioGroup, Textarea, etc.  |

**Comportamento:**

- Aplica a classe `.fieldError` ao wrapper quando há erro no campo.
- Exibe o label com indicador de obrigatório (`*`) quando `required=true`.
- Renderiza a mensagem de erro abaixo do input.

---

## Steps (Componentes de Etapa)

Cada etapa recebe `WizardStepProps`. Use `QuestionFields` para renderizar perguntas comuns em ordem. Os tipos disponíveis são `text`, `email`, `number`, `textarea`, `radio` e `select`.

```tsx
<QuestionFields
  {...props}
  questions={[
    { name: "idade", type: "number", label: "Idade", required: true, min: 18 },
    { name: "estado_civil", type: "select", label: "Estado Civil", required: true },
  ]}
/>
```

O rascunho armazena a entrada dos controles. O Zod valida e normaliza as respostas antes do envio. Layouts em colunas, avisos e controles com comportamento próprio, como a máscara de telefone, ficam no componente da etapa.

A numeração usa a ordem dos campos do schema de cada etapa e os vínculos de subquestões no contrato compartilhado. O formulário, o painel e a impressão usam esse cálculo antes de filtrar perguntas condicionais. Escreva os rótulos sem números.

### Steps implementados

| Step | Componente               | Campos                                                                                   |
| ---- | ------------------------ | ---------------------------------------------------------------------------------------- |
| 1    | `Step1DadosPessoais`     | Nome, idade, estado civil, profissão, empresa, endereço, telefone, e-mail, redes sociais |
| 2    | `Step2Familia`           | Qtd adultos, crianças, renda mensal, acordo, alergia                                     |
| 3    | `Step3Adocao`            | Motivo, animal específico, porte, sexo, idade, personalidade, atividade                  |
| 4    | `Step4Moradia`           | Responsável, horas sozinho, passeios, moradia, moradores, etc.                           |
| 5    | `Step5Historico`         | Outros animais, castrados, histórico, veterinário, ração                                 |
| 6    | `Step6Responsabilidades` | Coleira, adaptação, adestrador, carro, financeiro, vacinas                               |
| 7    | `Step7Termos`            | Divulgação, notícias, visitas, fotos, contribuição                                       |
| 8    | `Step8Hipoteticas`       | Cenários: gravidez, viagem, mudança, separação, falecimento                              |
| 9    | `Step9Situacoes`         | Cenários: perder, doença, morder, destruição, xixi errado                                |
| 10   | `Step10Finalizacao`      | Enxoval, devolução, termo, observações                                                   |

---

## Estilização

Utiliza **CSS Modules** via `WizardForm.module.css`. Classes principais:

| Classe             | Descrição                                           |
| ------------------ | --------------------------------------------------- |
| `.wizardContainer` | Container principal do wizard (900px, centralizado) |
| `.wizardHeader`    | Cabeçalho com progresso e indicadores               |
| `.progressBar`     | Barra de progresso visual                           |
| `.stepIndicators`  | Indicadores numéricos dos steps                     |
| `.stepContent`     | Container dos campos de cada step                   |
| `.field`           | Wrapper de campo individual                         |
| `.fieldRow`        | Grid de 2 colunas para campos lado a lado           |
| `.fieldError`      | Estilo de campo com erro (borda vermelha)           |
| `.errorSummary`    | Alerta de erro geral (campos obrigatórios)          |
| `.navigation`      | Container dos botões Anterior/Próximo               |
| `.subSection`      | Bloco destacado para agrupar campos                 |
| `.radioGroup`      | Layout horizontal para radio buttons                |

Animação de transição entre steps:

```css
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateX(10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
```

---

## Como alterar um campo ou uma etapa

- Declare a pergunta em `QuestionFields` e a validação no schema da versão correspondente. Os arquivos da versão inicial são `packages/contracts/src/adoption-form-v1.ts` e `packages/contracts/src/adoption-options-v1.ts`. Para rádio e select, o schema e o controle usam as opções da mesma chave.
- Ao adicionar um campo, declare seu armazenamento em `packages/backend/src/adapters/adoption/field-storage.ts`. Use `encrypted` para o bloco criptografado e `document` para um campo na raiz do documento.
- Ao adicionar uma etapa, registre seu ID, título e schema na versão do questionário. Use esse ID para cadastrar o componente e a descrição em `STEP_VIEWS` e a seção da ficha em `reviewSteps.ts`, no painel. A ficha impressa usa as mesmas seções do painel.
- A etapa **Sobre a Adoção** também usa os rótulos das alternativas na ficha e na impressão. Valores antigos sem alternativa correspondente aparecem como foram armazenados.

### Mudanças incompatíveis

- Registre um novo schema em `ADOPTION_FORM_VERSIONS` ao adicionar campos obrigatórios, retirar campos ou alterar valores aceitos, padrões ou normalização. Mantenha o schema anterior disponível para que abas já abertas e reenvios continuem usando a validação original.
- O rascunho guarda o ID da última etapa liberada e a versão do questionário. Na retomada, o wizard reaproveita as respostas reconhecidas e revalida as etapas anteriores. Rascunhos do formato antigo são lidos pela ordem original da versão 1.
- A chave de idempotência e a versão da tentativa são guardadas juntas. Enquanto o envio estiver sem confirmação, suas respostas continuam disponíveis para a validação original.
- Registre as seções históricas em `apps/admin/src/components/AdoptionApplicationDetails/reviewSteps.ts` e preserve os campos antigos em `ADOPTION_DETAIL_FIELDS`. Use outra chave quando a pergunta passar a ter um significado diferente.

A versão ativa é a 2. As regras em `adoption-form-v2.ts` ligam a permissão do proprietário ao aluguel e a justificativa à recusa de contratar adestrador. O rascunho mantém as respostas ao alternar opções durante o preenchimento. O schema omite respostas de perguntas que ficaram fora do envio, e a ficha da versão 2 mostra apenas as perguntas aplicáveis. A versão 1 preserva as respostas originais na ficha.

---

## Dependências

| Pacote         | Uso                                             |
| -------------- | ----------------------------------------------- |
| `zod`          | Validação de schemas por step                   |
| `react-router` | Leitura de query params (`?pet=`)               |
| `lucide-react` | Ícones (setas, check, alert, send)              |
| `fetch API`    | Envio de dados para API (`/api/adoption/create`) |

---

## Notas

- A navegação por `goToStep` permite voltar a steps anteriores, mas **não** permite pular para steps futuros não preenchidos.
- A cada transição de step, a página faz scroll suave para o topo (`window.scrollTo`).
- O nome do pet pode ser pré-preenchido via URL: `/formulario?pet=Rex`.
- A rota dinâmica permite *próximo* e *anterior* direto do navegador.
- Os dados são **salvos em sessão**, e não em um localStorage.
