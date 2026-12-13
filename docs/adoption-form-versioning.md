# Evolução do formulário de adoção

O Abrigo do Wlad está homologando o questionário com o cliente. A **v1** reúne
as regras vigentes e será a primeira versão de produção. Durante a homologação,
as mudanças fazem parte da v1. A camada de compatibilidade passa a ser necessária
para mudanças incompatíveis após a entrada em produção, prevista para 2027. O
marco é o início do uso real do formulário.

## Onde alterar o formulário

| Parte | Fonte |
| --- | --- |
| Validação e normalização de respostas, etapas e hierarquia das perguntas | [Schema da v1](../packages/contracts/src/adoption-form-v1.ts) |
| Valores aceitos e rótulos de rádio e select | [Alternativas da v1](../packages/contracts/src/adoption-options-v1.ts) |
| Versão ativa exposta ao site público e ao Worker | [Contrato de adoção](../packages/contracts/src/adoption-form.ts) |
| Controles e textos de cada etapa | [Wizard público](../apps/public/src/pages/BetaForm/components/WizardForm/README.md) |
| Classificação de armazenamento de cada resposta | [Política de armazenamento](../packages/backend/src/adapters/adoption/field-storage.ts) |
| Campos liberados pela API administrativa | [Contrato de leitura](../packages/contracts/src/adoptions.ts) |
| Seções e rótulos usados no painel e na impressão | [Ficha administrativa](../apps/admin/src/components/AdoptionApplicationDetails/reviewSteps.ts) |

A ordem dos campos do schema define a numeração. Em perguntas subordinadas,
o contrato também indica a pergunta ou o grupo pai. O painel, a impressão e o
formulário calculam a numeração antes de ocultar perguntas condicionais. Por
exemplo, **Detalhes da moradia** permanece **4.5** quando a **4.4.1** fica oculta.

Ao adicionar uma pergunta, defina o Zod, o controle, a classificação de
armazenamento e o rótulo na ficha. Uma regra que depende de outra resposta
deve valer no schema da etapa e no schema completo usado no POST. Se a pergunta
ficar oculta, decida se a resposta anterior deve ser omitida no envio. O rascunho
pode mantê-la enquanto a pessoa alterna opções.

## Quando criar uma nova versão após a publicação

- Correções de redação ou de layout que preservam o significado, as respostas
  aceitas e sua normalização podem permanecer na versão ativa.
- Adicionar uma pergunta obrigatória, remover uma pergunta, mudar o significado
  de uma resposta ou alterar opções, padrões e normalização pode tornar a mudança
  incompatível. Registre uma nova versão e congele a definição publicada
  anterior. Se uma pergunta passar a significar outra coisa, use outra chave.
- Se a mudança alterar a hierarquia ou os números usados para consultar fichas
  antigas, preserve a ordem e a numeração da versão original na leitura histórica.

## Como introduzir a primeira versão incompatível

1. **Registre os dois contratos.** Preserve o schema Zod, as alternativas, a
   ordem e a hierarquia da versão publicada. O Worker precisa reconhecer os
   contratos aceitos antes que o site público comece a enviar a nova versão.
   Se o Worker continuar aceitando pedidos sem `formVersion`, associe-os à
   versão publicada para aqueles clientes.
2. **Trate rascunhos como preenchimentos em andamento.** Use a versão e o ID da
   última etapa liberada para recuperar as respostas compatíveis. Revalide as
   etapas na nova versão e volte à primeira que precisar de revisão. Mantenha
   respostas reconhecidas para a pessoa poder corrigi-las.
3. **Trate reenvios como tentativas já iniciadas.** Uma tentativa sem confirmação
   conserva sua chave de idempotência e a versão original. O Worker deve
   validar e normalizar as respostas com o schema dessa versão. O CAPTCHA pode
   ser renovado. Um reenvio com o mesmo conteúdo confirma a mesma candidatura,
   e conteúdo diferente sob a mesma chave gera conflito.
4. **Selecione a apresentação pela versão gravada.** Preserve os campos
   históricos permitidos na API de detalhe e renderize a ficha com os rótulos e
   a numeração da versão enviada. O painel e a impressão usam a mesma definição.
5. **Verifique a transição.** Cubra um rascunho preenchido na versão anterior,
   um envio persistido cuja confirmação se perdeu e uma ficha com uma resposta
   a uma pergunta retirada. Teste também a validação por etapa e no Worker, a
   proteção contra reenvios com respostas diferentes e a autorização do detalhe.

O campo `formVersion` já vai no POST e na candidatura gravada. O rascunho e a
tentativa de envio também guardam essa informação. Na homologação, o Worker
aplica apenas a v1 e rejeita números de versão desconhecidos. Uma futura
migração de dados ou suporte a versões publicadas deve ser planejada quando
existir uma mudança incompatível real.
