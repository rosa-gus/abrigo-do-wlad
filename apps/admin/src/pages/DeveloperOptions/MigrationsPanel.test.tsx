import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { MigrationsPanel } from "./MigrationsPanel";
import { applyMigrationBatch, getMigrations, planMigrationPage } from "../../services/migrations";
import type { MigrationOverview } from "../../../shared/migrations";

vi.mock("../../services/migrations", () => ({
  applyMigrationBatch: vi.fn(), getMigrations: vi.fn(), planMigrationPage: vi.fn(),
}));

const overview: MigrationOverview = {
  project: "production-project", environment: "production", database: "(default)", release: "a".repeat(64),
  migrations: [{ id: "0001-publication-status", description: "Publicação", status: "pending", scanned: 0, changed: 0, attempts: 0, checkpoint: null }],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getMigrations).mockResolvedValue(overview);
  vi.mocked(planMigrationPage).mockResolvedValue({ counts: [{ id: "0001-publication-status", scanned: 2, changes: 2 }], cursor: null });
  vi.mocked(applyMigrationBatch).mockResolvedValue({ ...overview, migrations: overview.migrations.map(m => ({ ...m, status: "completed", scanned: 2, changed: 2 })) });
});

test("pending and interrupted migrations take priority over collapsed history", async () => {
  const [base] = overview.migrations;
  vi.mocked(getMigrations).mockResolvedValue({ ...overview, migrations: [
    { ...base, id: "0001-concluida", status: "completed", scanned: 2, changed: 1, attempts: 1 },
    { ...base, id: "0002-pendente" },
    { ...base, id: "0003-falhou", status: "failed", scanned: 1, changed: 1, attempts: 1 },
    { ...base, id: "0004-pendente" },
  ] });
  render(<MigrationsPanel />);

  const active = await screen.findByRole("list", { name: "Migrações pendentes" });
  expect(within(active).getAllByRole("heading").map(heading => heading.textContent)).toEqual([
    "0003-falhou", "0002-pendente", "0004-pendente",
  ]);
  expect(within(active).getByText(/Progresso confirmado/)).toBeInTheDocument();
  const historySummary = screen.getByText("Ver histórico (1)");
  const disclosure = historySummary.closest("details");
  expect(disclosure).not.toHaveAttribute("open");

  fireEvent.click(historySummary);
  expect(disclosure).toHaveAttribute("open");
  const history = screen.getByRole("list", { name: "Histórico de migrações" });
  expect(within(history).getByRole("heading", { name: "0001-concluida" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Atualizar histórico" }));
  expect(getMigrations).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(screen.getByRole("button", { name: "Atualizar histórico" })).toBeEnabled());
});

test("an up-to-date panel displays only the latest migration with its completion date", async () => {
  const [base] = overview.migrations;
  const finishedAt = "2026-12-26T15:00:00Z";
  vi.mocked(getMigrations).mockResolvedValue({ ...overview, migrations: [
    { ...base, status: "completed" },
    { ...base, id: "0002-mais-recente", status: "completed", finishedAt },
  ] });
  render(<MigrationsPanel />);

  const latest = await screen.findByRole("list", { name: "Última migração concluída" });
  expect(within(latest).getByRole("heading", { name: "0002-mais-recente" })).toBeInTheDocument();
  expect(latest.querySelector("time")).toHaveAttribute("datetime", finishedAt);
  expect(within(latest).queryByRole("heading", { name: base.id })).not.toBeInTheDocument();
  expect(screen.getByText("Ver histórico (1)").closest("details")).not.toHaveAttribute("open");
  expect(screen.queryByRole("button", { name: "Simular migrações" })).not.toBeInTheDocument();
});

test("production application requires completed preview and explicit confirmation, then continues bounded calls", async () => {
  vi.mocked(planMigrationPage).mockResolvedValueOnce({ counts: [{ id: "0001-publication-status", scanned: 1, changes: 1 }], cursor: { collectionIndex: 0, after: "dogs/a" } });
  vi.mocked(applyMigrationBatch).mockResolvedValueOnce({ ...overview, migrations: overview.migrations.map(m => ({ ...m, status: "running", scanned: 1, changed: 1 })) });
  render(<MigrationsPanel />);
  expect(await screen.findByText("production-project")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Aplicar / retomar" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Simular migrações" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Aplicar / retomar" })).toBeEnabled());
  expect(planMigrationPage).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/Simulação: 3 examinados/)).toBeInTheDocument();
  expect(applyMigrationBatch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Aplicar / retomar" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("production-project");
  expect(applyMigrationBatch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Aplicar migrações" }));
  await screen.findByText("Migrações concluídas. O histórico foi atualizado.");
  expect(applyMigrationBatch).toHaveBeenCalledTimes(2);
  expect(applyMigrationBatch).toHaveBeenCalledWith(overview, expect.any(AbortSignal));
});

test("a failed batch stops automatic execution and invalidates the confirmation", async () => {
  vi.mocked(applyMigrationBatch).mockRejectedValue(new Error("Outra execução está usando a trava do banco."));
  render(<MigrationsPanel />);
  await screen.findByText("production-project");
  fireEvent.click(screen.getByRole("button", { name: "Simular migrações" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Aplicar / retomar" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Aplicar / retomar" }));
  fireEvent.click(screen.getByRole("button", { name: "Aplicar migrações" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Outra execução");
  expect(applyMigrationBatch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Aplicar / retomar" })).toBeDisabled();
});

test("unmounting prevents the next batch while preserving the server checkpoint", async () => {
  let resolveBatch: (value: MigrationOverview) => void = () => {};
  vi.mocked(applyMigrationBatch).mockImplementationOnce(() => new Promise(resolve => { resolveBatch = resolve; }));
  const view = render(<MigrationsPanel />);
  await screen.findByText("production-project");
  fireEvent.click(screen.getByRole("button", { name: "Simular migrações" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Aplicar / retomar" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Aplicar / retomar" }));
  fireEvent.click(screen.getByRole("button", { name: "Aplicar migrações" }));
  const signal = vi.mocked(applyMigrationBatch).mock.calls[0][1];
  view.unmount();
  expect(signal?.aborted).toBe(true);
  resolveBatch(overview);
  await Promise.resolve();
  expect(applyMigrationBatch).toHaveBeenCalledTimes(1);
});
