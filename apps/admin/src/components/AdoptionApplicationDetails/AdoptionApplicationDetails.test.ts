import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { ADOPTION_STEPS, step1Schema, step2Schema } from "@abrigo/contracts/adoption-form";
import { ADOPTION_DETAIL_FIELDS } from "@abrigo/contracts/adoptions";
import { AdoptionDetailsSection } from ".";
import { getAdoptionReviewSteps } from "./reviewSteps";

const reviewSteps = getAdoptionReviewSteps({ tipo_moradia: "Alugada", adestrador: "Não" });

describe("adoption application review metadata", () => {
  test("covers every version-1 answer in the review and API detail", () => {
    const formFields = ADOPTION_STEPS.flatMap(({ schema }) => Object.keys(schema.shape));
    const reviewFields = reviewSteps.flatMap((step) =>
      step.fields.map((field) => field.key),
    );

    expect(new Set(reviewFields).size).toBe(reviewFields.length);
    expect(new Set(reviewFields)).toEqual(new Set(formFields));
    expect(ADOPTION_DETAIL_FIELDS).toEqual(expect.arrayContaining(formFields));
    expect(reviewSteps.map(({ id }) => id)).toEqual(ADOPTION_STEPS.map(({ id }) => id));
    for (const [index, { schema }] of ADOPTION_STEPS.entries()) {
      expect(reviewSteps[index].fields.map(({ key }) => key)).toEqual(Object.keys(schema.shape));
    }
  });

  test("displays the shared adoption option label and falls back to the stored answer", () => {
    const step = reviewSteps.find(({ id }) => id === "adocao")!;
    const html = renderToStaticMarkup(createElement(AdoptionDetailsSection, {
      application: { id: "application-options", porte: "Medio", personalidade: "Resposta antiga" },
      step,
    }));

    expect(html).toContain(">Médio (15 a 20kgs)</dd>");
    expect(html).toContain(">Resposta antiga</dd>");
  });

  test("omits inapplicable questions and preserves the other question numbers", () => {
    const getHousingNumbers = (tipo_moradia: string) => {
      const step = getAdoptionReviewSteps({ tipo_moradia }).find(({ id }) => id === "moradia")!;
      return Object.fromEntries(step.fields.map(({ key, number }) => [key, number]));
    };

    expect(getHousingNumbers("Alugada")).toMatchObject({
      proprietario_permite: "4.4.1",
      detalhes_moradia: "4.5",
      acesso: "4.10",
    });
    const ownedHome = getHousingNumbers("Propria");
    expect(ownedHome).not.toHaveProperty("proprietario_permite");
    expect(ownedHome.detalhes_moradia).toBe("4.5");

    const getTrainingFields = (adestrador: string) =>
      getAdoptionReviewSteps({ adestrador }).find(({ id }) => id === "responsabilidades")!.fields;
    expect(getTrainingFields("Não")).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "motivo_nao_adestrar", number: "6.5" }),
    ]));
    expect(getTrainingFields("Sim")).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "motivo_nao_adestrar" }),
    ]));
  });

  test("places the term after observations in version 1", () => {
    const finalStep = reviewSteps.find(({ id }) => id === "finalizacao")!;
    expect(finalStep.fields.slice(-2).map(({ key, number }) => [key, number])).toEqual([
      ["obs", "10.3"],
      ["termo_nao_repassar", "10.4"],
    ]);
  });

  test("renders each question and answer as semantic definition data", () => {
    const step = reviewSteps[0];
    const html = renderToStaticMarkup(createElement(AdoptionDetailsSection, {
      application: {
        id: "application-test",
        nome_adotante: "Lívia Martins",
      },
      step,
    }));

    expect(html).toContain("<dl");
    expect(html.match(/<dt/g)).toHaveLength(step.fields.length);
    expect(html.match(/<dd/g)).toHaveLength(step.fields.length);
    expect(html).toContain(">1.1.</span>");
    expect(html).toContain(">Nome do adotante</span>");
    expect(html).toContain(">Lívia Martins</dd>");
    expect(html).toContain(">Não informado</dd>");
  });

  test("renders numeric answers produced by the public form", () => {
    const application = {
      id: "application-numeric",
      idade: step1Schema.shape.idade.parse("28"),
      qtd_adultos: step2Schema.shape.qtd_adultos.parse("2"),
    };

    const html = reviewSteps.slice(0, 2).map((step) =>
      renderToStaticMarkup(createElement(AdoptionDetailsSection, { application, step })),
    ).join("");

    expect(html).toContain(">28</dd>");
    expect(html).toContain(">2</dd>");
  });

  test.each([
    [0, "0"],
    ["28", "28"],
    ["   ", "Não informado"],
    [undefined, "Não informado"],
  ])("renders age %j without treating zero as missing", (idade, expected) => {
    const html = renderToStaticMarkup(createElement(AdoptionDetailsSection, {
      application: { id: "application-age", idade },
      step: { ...reviewSteps[0], fields: [{ key: "idade", label: "Idade" }] },
    }));

    expect(html).toContain(`>${expected}</dd>`);
  });
});
