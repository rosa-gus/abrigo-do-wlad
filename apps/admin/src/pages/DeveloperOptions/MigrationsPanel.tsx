import { useEffect, useRef, useState } from "react";
import { Button } from "@jaci/ui/Button";
import { Badge } from "@jaci/ui/Badge";
import { Card, CardBody, CardContent, CardFooter, CardHeader, CardTitle } from "@jaci/ui/Card";
import { Separator } from "@jaci/ui/Separator";
import { ConfirmModal } from "../../components/ConfirmModal";
import type { MigrationOverview, MigrationPreview, MigrationState, MigrationTarget, PreviewCursor } from "@abrigo/contracts/migrations";
import { applyMigrationBatch, getMigrations, planMigrationPage } from "../../services/migrations";
import styles from "./DeveloperOptions.module.css";

const labels = { pending: "Pendente", running: "Em andamento", failed: "Falhou", completed: "Concluída" };
const statusVariants = { pending: "outline", running: "secondary", failed: "danger", completed: "success" } as const;
const completionDate = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

function MigrationList({ label, migrations, counts = [] }: {
  label: string;
  migrations: MigrationState[];
  counts?: MigrationPreview["counts"];
}) {
  return (
    <ul className={styles.migrationList} aria-label={label}>
      {migrations.map((migration, index) => {
        const count = counts.find(item => item.id === migration.id);
        const interrupted = migration.status === "running" || migration.status === "failed";
        return (
          <li key={migration.id}>
            {index > 0 && <Separator />}
            <div className={styles.migrationEntry}>
              <div className={styles.migrationRowHeader}>
                <h4>{migration.id}</h4>
                <Badge variant={statusVariants[migration.status]} size="sm">{labels[migration.status]}</Badge>
              </div>
              <p>{migration.description}</p>
              {migration.finishedAt && <p className={styles.migrationMeta}>
                Concluída em <time dateTime={migration.finishedAt}>{completionDate.format(new Date(migration.finishedAt))}</time>
              </p>}
              {migration.status !== "pending" && <p className={styles.migrationMeta}>
                {interrupted && "Progresso confirmado: "}{migration.scanned} examinados
                {" "}<Separator orientation="vertical" />{" "}
                {migration.changed} alterados
                {" "}<Separator orientation="vertical" />{" "}
                {migration.attempts} {migration.attempts === 1 ? "execução" : "execuções"}
              </p>}
              {count && <p className={styles.migrationMeta}>
                Simulação: {count.scanned} examinados
                {" "}<Separator orientation="vertical" />{" "}
                {count.changes} alterações previstas
              </p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function MigrationsPanel() {
  const [overview, setOverview] = useState<MigrationOverview | null>(null);
  const [counts, setCounts] = useState<MigrationPreview["counts"]>([]);
  const [reviewed, setReviewed] = useState<MigrationTarget | null>(null);
  const [busy, setBusy] = useState<"loading" | "plan" | "apply" | null>("loading");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    getMigrations(controller.signal).then(setOverview).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Não foi possível consultar as migrações.");
    }).finally(() => { if (!controller.signal.aborted) setBusy(null); });
    return () => { active.current?.abort(); };
  }, []);

  async function run(operation: "loading" | "plan" | "apply") {
    if (busy) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(operation);
    setError(null);
    setNotice(null);
    setConfirming(false);
    const target = reviewed;
    setReviewed(null);
    try {
      if (operation === "apply") {
        if (!target) throw new Error("Simule as migrações antes de aplicar.");
        for (;;) {
          const result = await applyMigrationBatch(target, controller.signal);
          if (controller.signal.aborted) return;
          setOverview(result);
          if (result.migrations.every(m => m.status === "completed")) break;
        }
        setNotice("Migrações concluídas. O histórico foi atualizado.");
      } else {
        const current = await getMigrations(controller.signal);
        if (controller.signal.aborted) return;
        setOverview(current);
        setCounts([]);
        if (operation === "plan") {
          let cursor: PreviewCursor | null = null;
          const totals = new Map<string, MigrationPreview["counts"][number]>();
          do {
            const page = await planMigrationPage(current, cursor, controller.signal);
            if (controller.signal.aborted) return;
            for (const count of page.counts) {
              const previous = totals.get(count.id) ?? { id: count.id, scanned: 0, changes: 0 };
              totals.set(count.id, { id: count.id, scanned: previous.scanned + count.scanned, changes: previous.changes + count.changes });
            }
            setCounts([...totals.values()]);
            cursor = page.cursor;
          } while (cursor);
          setReviewed(current);
          setNotice("Simulação concluída, sem gravar dados. Alterações posteriores serão conferidas na aplicação.");
        }
      }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Não foi possível continuar. Atualize o histórico antes de retomar.");
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  const migrations = overview?.migrations ?? [];
  const pending = migrations.filter(m => m.status !== "completed");
  const completed = migrations.filter(m => m.status === "completed").reverse();
  const needsAttention = pending.length > 0;
  const visible = needsAttention
    ? [...pending].sort((a, b) => Number(a.status === "pending") - Number(b.status === "pending"))
    : completed.slice(0, 1);
  const history = needsAttention ? completed : completed.slice(1);
  const failed = pending.some(m => m.status === "failed");
  const running = pending.some(m => m.status === "running");
  const pendingLabel = pending.length === 1 ? "1 pendente" : `${pending.length} pendentes`;
  const status = busy === "loading" ? "Consultando" : busy === "plan" ? "Simulando" : busy === "apply" ? "Aplicando"
    : error || failed ? "Requer atenção" : running ? "Execução iniciada" : needsAttention ? pendingLabel : overview ? "Atualizado" : "Indisponível";
  return (
    <section className={styles.optionSection} aria-labelledby="migrations-title" aria-busy={busy !== null}>
      <Separator className={styles.optionSeparator} />
      <Card tone="muted" size="sm" className={styles.migrationController}>
        <CardBody>
          <CardHeader className={styles.migrationHeader}>
            <CardTitle id="migrations-title">Migrações de dados</CardTitle>
            <Badge variant={error || failed ? "danger" : !busy && overview && !needsAttention ? "success" : "outline"} size="sm">{status}</Badge>
          </CardHeader>
          <CardContent className={styles.migrationContent}>
            {overview && <>
              <div className={styles.migrationTarget}>
                <Badge variant={overview.environment === "production" ? "primary" : "secondary"} size="sm">
                  {overview.environment === "production" ? "Produção" : overview.environment === "mock" ? "Simulado" : "Desenvolvimento"}
                </Badge>
                <span>Projeto: <strong>{overview.project}</strong></span>
                <span>Banco: {overview.database}</span>
              </div>
              <Separator />
              {visible.length > 0
                ? <MigrationList label={needsAttention ? "Migrações pendentes" : "Última migração concluída"} migrations={visible} counts={needsAttention ? counts : []} />
                : <p>Nenhuma migração disponível nesta versão.</p>}
              <details className={styles.migrationHistory}>
                <summary>Ver histórico{history.length > 0 && ` (${history.length})`}</summary>
                {history.length > 0
                  ? <MigrationList label="Histórico de migrações" migrations={history} />
                  : <p>Nenhuma outra migração concluída.</p>}
                <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => void run("loading")}>Atualizar histórico</Button>
              </details>
            </>}
            <div className={styles.migrationFeedback} aria-live="polite">
              {busy && <p role="status">{busy === "plan" ? "Simulando documentos, sem gravar..." : busy === "apply" ? "Aplicando em lotes. Aguarde a confirmação..." : "Consultando histórico..."}</p>}
              {error && <p className={styles.error} role="alert">{error}</p>}
              {notice && <p className={styles.notice}>{notice}</p>}
            </div>
            {!overview && error && <Button variant="outline" onClick={() => void run("loading")}>Tentar novamente</Button>}
          </CardContent>
        </CardBody>
        {needsAttention && (
          <CardFooter className={styles.migrationActions}>
            <Button variant="outline" disabled={busy !== null} onClick={() => void run("plan")}>Simular migrações</Button>
            <Button disabled={busy !== null || !reviewed} onClick={() => setConfirming(true)}>Aplicar / retomar</Button>
          </CardFooter>
        )}
      </Card>
      <ConfirmModal isOpen={confirming} onClose={() => setConfirming(false)} onConfirm={() => void run("apply")}
        title="Aplicar migrações neste banco?" tone="warning" confirmText="Aplicar migrações"
        message={<>Destino: <strong>{reviewed?.project}</strong> ({reviewed?.environment}), banco {reviewed?.database}. Serão aplicadas ou retomadas as migrações pendentes: {pending.map(m => m.id).join(", ")}. Os lotes confirmados são gravados imediatamente. Se sair da página, você poderá retomar pelo último lote confirmado.</>} />
    </section>
  );
}
