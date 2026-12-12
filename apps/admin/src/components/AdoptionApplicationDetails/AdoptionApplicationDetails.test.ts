import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { ADOPTION_FORM_VERSIONS, step1Schema, step2Schema } from "@abrigo/contracts/adoption-form";
import { ADOPTION_DETAIL_FIELDS } from "@abrigo/contracts/adoptions";
import { AdoptionDetailsSection } from ".";
import { getAdoptionReviewSteps } from "./reviewSteps";

const reviewSteps = getAdoptionReviewSteps({ formVersion: 1 });

describe("adoption application review metadata", () => {
  test("covers every historical version-1 answer in the review and API detail", () => {
    const { steps } = ADOPTION_FORM_VERSIONS[1];
    const formFields = steps.flatMap(({ schema }) => Object.keys(schema.shape));
    const reviewFields = reviewSteps.flatMap((step) =>
      step.fields.map((field) => field.key),
    );

    expect(new Set(reviewFields).size).toBe(reviewFields.length);
    expect(new Set(reviewFields)).toEqual(new Set(formFields));
    expect(ADOPTION_DETAIL_FIELDS).toEqual(expect.arrayContaining(formFields));
    expect(getAdoptionReviewSteps()).toBe(reviewSteps);
    expect(reviewSteps.map(({ id }) => id)).toEqual(steps.map(({ id }) => id));
    for (const [index, { schema }] of steps.entries()) {
      expect(reviewSteps[index].fields.map(({ key }) => key)).toEqual(Object.keys(schema.shape));
    }
  });

  test("displays the shared adoption option label and preserves a legacy answer", () => {
    const step = reviewSteps.find(({ id }) => id === "adocao")!;
    const html = renderToStaticMarkup(createElement(AdoptionDetailsSection, {
      application: { id: "application-options", porte: "Medio", personalidade: "Resposta antiga" },
      step,
    }));

    expect(html).toContain(">Médio (15 a 20kgs)</dd>");
    expect(html).toContain(">Resposta antiga</dd>");
  });

  test("keeps historical conditional answers visible while version 2 omits inapplicable questions", () => {
    const application = {
      id: "application-conditional",
      tipo_moradia: "Propria",
      proprietario_permite: "Nao aplica",
      adestrador: "Sim",
      motivo_nao_adestrar: "Muito caro",
    };
    function renderQuestions(formVersion: 1 | 2) {
      const versioned = { ...application, formVersion };
      return getAdoptionReviewSteps(versioned)
        .filter(({ id }) => id === "moradia" || id === "responsabilidades")
        .map((step) => renderToStaticMarkup(createElement(AdoptionDetailsSection, { application: versioned, step })))
        .join("");
    }

    const historical = renderQuestions(1);
    expect(historical).toContain(">Nao aplica</dd>");
    expect(historical).toContain(">Muito caro</dd>");
    const current = renderQuestions(2);
    expect(current).not.toContain("Proprietário permite animais?");
    expect(current).not.toContain("Motivo para não contratar");
  });

  test("numbers conditional questions before filtering the review and preserves historical numbering", () => {
    const getHousingNumbers = (formVersion: 1 | 2, tipo_moradia: string) => {
      const step = getAdoptionReviewSteps({ formVersion, tipo_moradia }).find(({ id }) => id === "moradia")!;
      return Object.fromEntries(step.fields.map(({ key, number }) => [key, number]));
    };

    expect(getHousingNumbers(1, "Alugada")).toMatchObject({
      proprietario_permite: "4.5",
      detalhes_moradia: "4.6",
      acesso: "4.11",
    });
    expect(getHousingNumbers(2, "Alugada")).toMatchObject({
      proprietario_permite: "4.4.1",
      detalhes_moradia: "4.5",
      acesso: "4.10",
    });
    const ownedHome = getHousingNumbers(2, "Propria");
    expect(ownedHome).not.toHaveProperty("proprietario_permite");
    expect(ownedHome.detalhes_moradia).toBe("4.5");

    const legacyNumbers = ADOPTION_FORM_VERSIONS[1].questionNumbers;
    const currentNumbers = ADOPTION_FORM_VERSIONS[2].questionNumbers;
    for (const [field, number] of Object.entries(legacyNumbers)) {
      if (!number?.startsWith("4.") && field !== "obs" && field !== "termo_nao_repassar") {
        expect(currentNumbers[field]).toBe(number);
      }
    }
  });

  test("places the term after observations in version 2 and preserves the version 1 order", () => {
    const finalFields = (formVersion: 1 | 2) => {
      const step = getAdoptionReviewSteps({ formVersion }).find(({ id }) => id === "finalizacao")!;
      return step.fields.slice(-2).map(({ key, number }) => [key, number]);
    };
    expect(finalFields(1)).toEqual([["termo_nao_repassar", "10.3"], ["obs", "10.4"]]);
    expect(finalFields(2)).toEqual([["obs", "10.3"], ["termo_nao_repassar", "10.4"]]);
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
