import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSystemSettings } from "@/services/systemService";
import type { Dog } from "@/types/dogs";
import { shareDogProfile } from "@/utils/shareDog";
import { DogModal } from ".";

vi.mock("@/hooks/useIsDesktop", () => ({
  useIsDesktop: () => true,
}));

vi.mock("@/services/systemService", () => ({
  getSystemSettings: vi.fn().mockResolvedValue({ acceptingApplications: true }),
}));

vi.mock("@/utils/shareDog", () => ({
  shareDogProfile: vi.fn(),
}));

vi.mock("@/utils/analytics", () => ({
  analytics: {
    trackButtonClick: vi.fn(),
    trackConversionIntent: vi.fn(),
  },
}));

const dog: Dog = {
  id: "dog-1",
  publicSlug: "pacoca",
  nome: "Paçoca",
  idade: "2 anos",
  cateIdade: "adulto",
  sexo: "Macho",
  temperamento: "Dócil",
  tags: ["dócil"],
  status: "Vacinado e Castrado",
  fotos: ["https://example.com/pacoca.jpg"],
  cor: "caramelo",
};

it("desativa a adoção e explica a pausa quando a disponibilidade é confirmada", async () => {
  vi.mocked(getSystemSettings).mockResolvedValueOnce({ acceptingApplications: false });
  const label = "Tenho interesse em adotar";

  render(
    <MemoryRouter>
      <DogModal dog={dog} isOpen onClose={vi.fn()} />
    </MemoryRouter>,
  );

  expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: label })).toBeDisabled();
  expect(screen.queryByRole("link", { name: label })).not.toBeInTheDocument();
  expect(screen.getByText("As solicitações de adoção estão temporariamente pausadas.")).toBeVisible();
});

describe("DogModal sharing", () => {
  beforeEach(() => {
    vi.mocked(shareDogProfile).mockResolvedValue("copied");
  });

  it("shares the selected dog and confirms the copied-link fallback", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <DogModal dog={dog} isOpen onClose={vi.fn()} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Compartilhar" }));

    expect(shareDogProfile).toHaveBeenCalledWith(dog);
    expect(await screen.findByText("Link copiado!")).toBeInTheDocument();
  });
});
