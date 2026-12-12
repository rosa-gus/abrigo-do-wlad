import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";

import { useIsDesktop } from "@/hooks/useIsDesktop";

import { VALID_ADOPTION_APPLICATION } from "../../../../test/fixtures/adoption";
import { chooseRadio, selectField } from "../../../../test/helpers/wizard";
import {
  ADOPTION_RECAPTCHA_ACTION,
  RECAPTCHA_SCRIPT_ID,
} from "./recaptcha";
import { ADOPTION_IDEMPOTENCY_STORAGE_KEY } from "./submission";
import { WizardForm } from ".";
import { WIZARD_STORAGE_KEYS } from "./wizardStorage";

vi.mock("@/hooks/useIsDesktop", () => ({
  useIsDesktop: vi.fn(() => false),
}));

function renderWizard(
  initialEntry = "/beta/formulario/step/1",
  onSubmitSuccess = vi.fn(),
) {
  const view = render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/beta/formulario/step/:step"
          element={<WizardForm onSubmitSuccess={onSubmitSuccess} />}
        />
      </Routes>
    </MemoryRouter>,
  );

  return { ...view, onSubmitSuccess };
}

function installRecaptcha(token = "captcha-token") {
  const execute = vi.fn().mockResolvedValue(token);
  const ready = vi.fn((callback: () => void) => callback());
  vi.stubGlobal("grecaptcha", { ready, execute });
  return { ready, execute };
}

function prepareLastStep() {
  sessionStorage.setItem(
    WIZARD_STORAGE_KEYS.formData,
    JSON.stringify(VALID_ADOPTION_APPLICATION),
  );
  sessionStorage.setItem(WIZARD_STORAGE_KEYS.highestStep, "9");
}

describe("WizardForm", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubEnv("VITE_RECAPTCHA_PUBLIC_KEY", "synthetic-public-key");
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.showWarning, "false");
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.dialogShown, "true");
    vi.mocked(useIsDesktop).mockReturnValue(false);
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  });

  afterEach(() => {
    document.getElementById(RECAPTCHA_SCRIPT_ID)?.remove();
    vi.unstubAllEnvs();
  });

  it("remove o reCAPTCHA ao sair do wizard e o recarrega ao voltar", () => {
    const firstView = renderWizard();
    const badge = document.createElement("div");
    badge.className = "grecaptcha-badge";
    document.body.appendChild(badge);

    const runtimeScript = document.createElement("script");
    runtimeScript.src =
      "https://www.gstatic.com/recaptcha/releases/test/recaptcha__pt_br.js";
    document.head.appendChild(runtimeScript);

    expect(document.getElementById(RECAPTCHA_SCRIPT_ID)).toBeInTheDocument();
    expect(document.querySelector(".grecaptcha-badge")).toBeInTheDocument();

    firstView.unmount();

    expect(document.getElementById(RECAPTCHA_SCRIPT_ID)).not.toBeInTheDocument();
    expect(document.querySelector(".grecaptcha-badge")).not.toBeInTheDocument();
    expect(runtimeScript).not.toBeInTheDocument();

    const secondView = renderWizard();
    expect(document.getElementById(RECAPTCHA_SCRIPT_ID)).toBeInTheDocument();
    secondView.unmount();
  });

  it("exibe os quatro avisos iniciais e persiste a decisão de prosseguir", async () => {
    sessionStorage.removeItem(WIZARD_STORAGE_KEYS.showWarning);
    const user = userEvent.setup();

    renderWizard();

    expect(screen.getByText("Uma decisão para toda a vida")).toBeInTheDocument();
    expect(screen.getByText("Antes de começar · 1 de 4")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Como funciona o processo")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Quem será responsável")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Taxa de adoção")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByText("Quem será responsável")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Próximo" }));

    await user.click(
      screen.getByRole("button", { name: /Estou ciente e quero continuar/ }),
    );

    expect(screen.getByText("Dados Pessoais")).toBeInTheDocument();
    await waitFor(() =>
      expect(sessionStorage.getItem(WIZARD_STORAGE_KEYS.showWarning)).toBe(
        "false",
      ),
    );
  });

  it("retoma o preenchimento salvo sem interromper com um modal", () => {
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.formData, JSON.stringify(VALID_ADOPTION_APPLICATION));
    renderWizard();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Retomamos seu preenchimento nesta aba.");
    expect(screen.getByLabelText(/Nome do adotante/)).toHaveValue(VALID_ADOPTION_APPLICATION.nome_adotante);
  });

  it("só descarta as respostas após a confirmação explícita", async () => {
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.formData, JSON.stringify(VALID_ADOPTION_APPLICATION));
    sessionStorage.setItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY, "saved-key");
    const user = userEvent.setup();
    renderWizard();
    await user.click(screen.getByRole("button", { name: "Começar novo formulário" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Começar um novo formulário?");
    await user.click(screen.getByRole("button", { name: "Continuar preenchendo" }));
    expect(screen.getByLabelText(/Nome do adotante/)).toHaveValue(VALID_ADOPTION_APPLICATION.nome_adotante);
    expect(sessionStorage.getItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY)).toBe("saved-key");
    await user.click(screen.getByRole("button", { name: "Começar novo formulário" }));
    await user.click(screen.getByRole("button", { name: "Apagar respostas e recomeçar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByLabelText(/Nome do adotante/)).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Começar novo formulário" })).not.toBeInTheDocument();
    expect(sessionStorage.getItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY)).toBeNull();
  });

  it("pré-preenche o animal recebido pela URL", async () => {
    prepareLastStep();
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.formData, JSON.stringify({ ...VALID_ADOPTION_APPLICATION, animal_especifico: "" }));

    renderWizard("/beta/formulario/step/3?pet=Amora");

    expect(
      await screen.findByLabelText(/Animal específico/),
    ).toHaveValue("Amora");
  });

  it("troca a etapa renderizada após uma validação bem-sucedida", async () => {
    sessionStorage.setItem(
      WIZARD_STORAGE_KEYS.formData,
      JSON.stringify(VALID_ADOPTION_APPLICATION),
    );
    const user = userEvent.setup();

    renderWizard();
    await user.click(screen.getByRole("button", { name: /Próximo/ }));

    expect(await screen.findByText("Família e Renda")).toBeInTheDocument();
    expect(screen.getByText("Etapa 2 de 10")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Etapa 2 de 10: Família e Renda" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: /Anterior/ }));
    expect(screen.getByRole("heading", { name: "Etapa 1 de 10: Dados Pessoais" })).toHaveFocus();
  });

  it("leva o foco ao primeiro campo inválido e permite tentar novamente", async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole("button", { name: /Próximo/ }));
    expect(screen.getByLabelText(/Nome do adotante/)).toHaveFocus();

    await user.type(screen.getByLabelText(/Nome do adotante/), "Maria da Silva");
    await user.click(screen.getByRole("button", { name: /Próximo/ }));
    expect(screen.getByLabelText(/Idade/)).toHaveFocus();
    expect(screen.getByText("Etapa 1 de 10")).toBeInTheDocument();
  });

  it("bloqueia o envio quando a última etapa é inválida", async () => {
    prepareLastStep();
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.formData, JSON.stringify({ ...VALID_ADOPTION_APPLICATION, enxoval: "" }));
    const { execute } = installRecaptcha();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    renderWizard("/beta/formulario/step/10");
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    expect(
      screen.getByText(/Revise os campos indicados/),
    ).toBeInTheDocument();
    expect(execute).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("revalida etapas anteriores antes de enviar e leva à primeira resposta inválida", async () => {
    prepareLastStep();
    const { execute } = installRecaptcha();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWizard("/beta/formulario/step/10");
    await user.click(screen.getByText("Navegar pelas etapas"));
    await user.click(screen.getByRole("button", { name: "1. Dados Pessoais" }));
    await user.clear(screen.getByLabelText(/Nome do adotante/));
    await user.click(screen.getByText("Navegar pelas etapas"));
    await user.click(screen.getByRole("button", { name: "10. Finalização" }));
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));
    expect(await screen.findByLabelText(/Nome do adotante/)).toHaveFocus();
    expect(screen.getByText("Etapa 1 de 10")).toBeInTheDocument();
    expect(execute).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("informa quando o reCAPTCHA não está disponível", async () => {
    prepareLastStep();
    vi.stubGlobal("grecaptcha", undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const user = userEvent.setup();

    renderWizard("/beta/formulario/step/10");
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    fireEvent.error(document.getElementById(RECAPTCHA_SCRIPT_ID)!);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir a verificação de segurança.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envia em desenvolvimento sem carregar ou executar reCAPTCHA", async () => {
    vi.stubGlobal("__ADOPTION_RECAPTCHA_BYPASS__", true);
    prepareLastStep();
    vi.stubGlobal("grecaptcha", undefined);
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ data: { id: "local-application" } }, { status: 201 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { onSubmitSuccess } = renderWizard("/beta/formulario/step/10");

    expect(document.getElementById(RECAPTCHA_SCRIPT_ID)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    await waitFor(() =>
      expect(onSubmitSuccess).toHaveBeenCalledWith({
        applicationId: "local-application",
      }),
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).captchaToken).toBe("");
  });

  it("envia o payload validado com CAPTCHA e chave de idempotência", async () => {
    prepareLastStep();
    const { execute } = installRecaptcha("captcha-final");
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(
        { message: "Created", data: { id: "application-123" } },
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const onSubmitSuccess = vi.fn();
    const user = userEvent.setup();

    renderWizard("/beta/formulario/step/10", onSubmitSuccess);
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    await waitFor(() =>
      expect(onSubmitSuccess).toHaveBeenCalledWith({
        applicationId: "application-123",
      }),
    );
    expect(execute).toHaveBeenCalledWith(expect.any(String), {
      action: ADOPTION_RECAPTCHA_ACTION,
    });

    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = request.headers as Record<string, string>;
    const body = JSON.parse(request.body as string) as Record<string, unknown>;

    expect(headers["Idempotency-Key"]).toEqual(expect.any(String));
    expect(body.nome_adotante).toBe(
      VALID_ADOPTION_APPLICATION.nome_adotante,
    );
    expect(body.captchaToken).toBe("captcha-final");
    expect(body.formVersion).toBe(2);
    expect(
      sessionStorage.getItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY),
    ).toBeNull();
    for (const key of Object.values(WIZARD_STORAGE_KEYS)) {
      expect(sessionStorage.getItem(key)).toBeNull();
    }
    const submit = screen.getByRole("button", { name: /Enviar Respostas/ });
    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("deixa o termo por último e bloqueia o envio enquanto a resposta for Não", async () => {
    prepareLastStep();
    const { execute } = installRecaptcha();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderWizard("/beta/formulario/step/10");

    const observations = screen.getByRole("textbox", { name: /^10\.3\. Espaço para observações/ });
    const callout = screen.getByRole("note", { name: "IMPORTANTE!" });
    const warning = screen.getByRole("heading", { name: "IMPORTANTE!" });
    const term = screen.getByRole("radiogroup", { name: /^10\.4\. Concorda com o termo acima/ });
    expect(callout).toContainElement(warning);
    expect(callout).not.toContainElement(term);
    expect(observations.compareDocumentPosition(warning) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(warning.compareDocumentPosition(term) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const submit = screen.getByRole("button", { name: "Enviar Respostas" });
    chooseRadio(/Concorda com o termo acima/, "Não");
    expect(submit).toBeDisabled();
    expect(submit).toHaveAccessibleDescription("Para enviar a candidatura, é preciso concordar com o termo acima.");
    fireEvent.submit(submit.closest("form")!);
    expect(execute).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();

    chooseRadio(/Concorda com o termo acima/, "Sim");
    expect(submit).toBeEnabled();
    expect(submit).not.toHaveAttribute("aria-describedby");
  });

  it("exibe os erros do servidor nas perguntas e leva o foco à primeira etapa afetada", async () => {
    prepareLastStep();
    installRecaptcha();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      message: "Validation failed",
      errors: {
        errors: [],
        properties: {
          moradores: { errors: ["Revise quem mora na residência."] },
          email: { errors: ["Informe outro e-mail."] },
          telefone: { errors: ["Revise o telefone."] },
        },
      },
    }, { status: 400 })));
    const user = userEvent.setup();

    renderWizard("/beta/formulario/step/10");
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    const phone = await screen.findByLabelText(/Telefone/);
    expect(phone).toHaveFocus();
    expect(phone).toHaveAccessibleDescription("Revise o telefone.");
    expect(phone).toHaveValue(VALID_ADOPTION_APPLICATION.telefone);
    expect(screen.getByLabelText(/E-mail/)).toHaveAccessibleDescription("Informe outro e-mail.");
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
    fireEvent.change(phone, { target: { value: "11987654321" } });
    expect(phone).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Informe outro e-mail.")).toBeInTheDocument();

    await user.click(screen.getByText("Navegar pelas etapas"));
    await user.click(screen.getByRole("button", { name: "4. Rotina e Moradia" }));

    expect(screen.getByText("Revise quem mora na residência.")).toBeInTheDocument();
  });

  it("mostra um erro geral quando nenhuma pergunta da resposta pode ser corrigida", async () => {
    prepareLastStep();
    installRecaptcha();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      message: "Validation failed",
      errors: {
        errors: ["Não foi possível validar este envio."],
        properties: { captchaToken: { errors: ["Token inválido."] } },
      },
    }, { status: 400 })));
    const user = userEvent.setup();

    renderWizard("/beta/formulario/step/10");
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível validar este envio.");
    expect(screen.getByText("Etapa 10 de 10")).toBeInTheDocument();
    expect(screen.queryByText("Token inválido.")).not.toBeInTheDocument();
  });

  it("retoma o rascunho da versão 1 na primeira pergunta que precisa de revisão na versão 2", async () => {
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.draft, JSON.stringify({
      formVersion: 1,
      highestStepId: "finalizacao",
      answers: { ...VALID_ADOPTION_APPLICATION, tipo_moradia: "Alugada", adestrador: "Não" },
    }));
    const user = userEvent.setup();
    renderWizard("/beta/formulario/step/10");

    await screen.findByRole("heading", { name: /Etapa 4 de 10/ });
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Informe se o proprietário permite animais.")).toBeInTheDocument();
    chooseRadio(/Sobre sua moradia/, "Própria");
    expect(screen.queryByText(/Revise os campos indicados/)).not.toBeInTheDocument();
    chooseRadio(/Sobre sua moradia/, "Alugada");
    chooseRadio(/proprietário permite animais/, "Não sei");
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    await screen.findByRole("heading", { name: /Etapa 5 de 10/ });
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    await screen.findByRole("heading", { name: /Etapa 6 de 10/ });
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Informe por que não contrataria um adestrador.")).toBeInTheDocument();
    await selectField(/qual motivo/, "É muito caro");
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    await screen.findByRole("heading", { name: /Etapa 7 de 10/ });

    expect(JSON.parse(sessionStorage.getItem(WIZARD_STORAGE_KEYS.draft)!)).toMatchObject({
      formVersion: 2,
      highestStepId: "termos",
      answers: { obs: VALID_ADOPTION_APPLICATION.obs, proprietario_permite: "Nao sei", motivo_nao_adestrar: "Muito caro" },
    });
  });

  it("confirma um envio da versão 1 com a chave original sem exigir as respostas da versão 2", async () => {
    const key = "123e4567-e89b-42d3-a456-426614174000";
    sessionStorage.setItem(ADOPTION_IDEMPOTENCY_STORAGE_KEY, JSON.stringify({ idempotencyKey: key, formVersion: 1 }));
    prepareLastStep();
    sessionStorage.setItem(WIZARD_STORAGE_KEYS.formData, JSON.stringify({
      ...VALID_ADOPTION_APPLICATION,
      tipo_moradia: "Alugada",
      adestrador: "Não",
    }));
    installRecaptcha();
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { id: key, duplicate: true } }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { onSubmitSuccess } = renderWizard("/beta/formulario/step/10");

    await screen.findByRole("heading", { name: /Etapa 4 de 10/ });
    await user.click(screen.getByRole("button", { name: "Confirmar envio anterior" }));
    await waitFor(() => expect(onSubmitSuccess).toHaveBeenCalledWith({ applicationId: key }));
    const [, request] = fetchMock.mock.calls[0];
    expect(request.headers["Idempotency-Key"]).toBe(key);
    expect(JSON.parse(request.body)).toMatchObject({
      formVersion: 1,
      proprietario_permite: "Nao aplica",
      motivo_nao_adestrar: "Nao se aplica",
    });
  });

  it("reutiliza a chave e a versão da tentativa após uma falha e a reabertura do wizard", async () => {
    prepareLastStep();
    installRecaptcha();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ message: "Falha temporária" }, { status: 503 }),
      )
      .mockResolvedValueOnce(
        Response.json(
          { message: "Created", data: { id: "application-retry" } },
          { status: 201 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onSubmitSuccess = vi.fn();
    const user = userEvent.setup();

    const firstView = renderWizard("/beta/formulario/step/10", onSubmitSuccess);
    const submit = screen.getByRole("button", { name: /Enviar Respostas/ });

    await user.click(submit);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Falha temporária",
    );
    firstView.unmount();
    installRecaptcha("fresh-captcha");
    renderWizard("/beta/formulario/step/10", onSubmitSuccess);
    await user.click(screen.getByRole("button", { name: /Enviar Respostas/ }));

    await waitFor(() =>
      expect(onSubmitSuccess).toHaveBeenCalledWith({
        applicationId: "application-retry",
      }),
    );

    const firstHeaders = fetchMock.mock.calls[0][1]
      .headers as Record<string, string>;
    const secondHeaders = fetchMock.mock.calls[1][1]
      .headers as Record<string, string>;
    expect(secondHeaders["Idempotency-Key"]).toBe(
      firstHeaders["Idempotency-Key"],
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ formVersion: 2 });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ formVersion: 2, captchaToken: "fresh-captcha" });
  });
});
