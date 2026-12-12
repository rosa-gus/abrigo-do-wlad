import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { ADOPTION_FORM_VERSIONS, step1Schema, step2Schema } from "@abrigo/contracts/adoption-form";
import { ADOPTION_DETAIL_FIELDS } from "@abrigo/contracts/adoptions";
import { AdoptionDetailsSection } from ".";
import { getAdoptionReviewSteps } from "./reviewSteps";

const reviewSteps = getAdoptionReviewSteps(1);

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
