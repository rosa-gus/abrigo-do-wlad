import { useEffect, useRef, useState } from "react";
import containerStyles from "../DashboardContainer.module.css";
import * as Lucide from "lucide-react";
import { Button } from "@jaci/ui/Button";
import { Badge } from "@jaci/ui/Badge";
import { EmptyState } from "@jaci/ui/EmptyState";
import {
  Card,
  CardBody,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@jaci/ui/Card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@jaci/ui/Dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@jaci/ui/Select";
import { Skeleton } from "@jaci/ui/Skeleton";
import { Separator } from "@jaci/ui/Separator";
import { Toggle } from "@jaci/ui/Toggle";
import { getSystemSettings, updateSystemSettings } from "../../services/systemSettings";
import { ApiError } from "../../services/api";
import { AdoptionDetailsSection } from "../../components/AdoptionApplicationDetails";
import { getAdoptionReviewSteps, type AdoptionReviewStep } from "../../components/AdoptionApplicationDetails/reviewSteps";
import {
  getAdoptionApplication,
  getAdoptionApplicationsPage,
  updateAdoptionStatus,
} from "../../services/adoptions";
import { ConfirmModal } from "../../components/ConfirmModal";
import { ErrorModal } from "../../components/ErrorModal";
import { SuccessModal } from "../../components/SuccessModal";
import type {
  AdoptionRequest,
  AdoptionRequestSummary,
} from "../../types/adoptions";
import styles from "./AdoptionsDashboard.module.css";

interface ExpirationPresentation {
  expired: boolean;
  label: string;
  title: string;
  variant: "danger" | "outline";
}

const DAY_IN_MS = 86_400_000;

interface ReviewSectionNavigationProps {
  steps: readonly AdoptionReviewStep[];
  activeStep: number;
  onStepChange: (step: number) => void;
}

function ReviewSectionNavigation({
  steps,
  activeStep,
  onStepChange,
}: ReviewSectionNavigationProps) {
  const activeItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeStep]);

  return (
    <>
      <div className={styles.mobileSectionPicker}>
        <label
          className={styles.mobileSectionLabel}
          htmlFor="adoption-review-section"
        >
          Seção
        </label>
        <Select
          value={String(activeStep)}
          onValueChange={(value) => onStepChange(Number(value))}
        >
          <SelectTrigger
            id="adoption-review-section"
            className={styles.mobileSectionTrigger}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Seções da ficha</SelectLabel>
              {steps.map(({ id, label }, index) => (
                <SelectItem
                  key={id}
                  value={String(index)}
                  className={styles.mobileSectionOption}
                >
                  {index + 1}. {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <nav
        className={styles.desktopSectionNavigation}
        aria-label="Seções da ficha de adoção"
      >
        <p className={styles.sectionNavigationLabel}>Seções da ficha</p>
        <ol className={styles.sectionNavigationList}>
          {steps.map(({ id, label, icon: Icon }, index) => {
            const isActive = activeStep === index;

            return (
              <li key={id}>
                <button
                  ref={isActive ? activeItemRef : undefined}
                  type="button"
                  className={`${styles.sectionNavigationItem} ${isActive ? styles.sectionNavigationItemActive : ""}`}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => onStepChange(index)}
                >
                  <span
                    className={styles.sectionNavigationNumber}
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Icon
                    className={styles.sectionNavigationIcon}
                    size={17}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

function getExpirationPresentation(
  expiresAt?: string,
): ExpirationPresentation | null {
  if (!expiresAt) return null;

  const expiration = new Date(expiresAt);
  const expirationTime = expiration.getTime();
  if (!Number.isFinite(expirationTime)) return null;

  const now = new Date();
  const formattedExpiration = expiration.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });

  if (expirationTime <= now.getTime()) {
    return {
      expired: true,
      label: "Prazo expirado",
      title: `Expirou em ${formattedExpiration}`,
      variant: "danger",
    };
  }

  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const expirationDay = Date.UTC(
    expiration.getFullYear(),
    expiration.getMonth(),
    expiration.getDate(),
  );
  const daysLeft = Math.max(0, Math.round((expirationDay - today) / DAY_IN_MS));
  const label =
    daysLeft === 0
      ? "Expira hoje"
      : daysLeft === 1
        ? "Expira amanhã"
        : `Expira em ${daysLeft} dias`;

  return {
    expired: false,
    label,
    title: `Expira em ${formattedExpiration}`,
    variant: daysLeft <= 2 ? "danger" : "outline",
  };
}

export default function AdoptionsDashboard() {
  const [allowsNewRequests, setAllowsNewRequests] = useState<boolean | null>(null);
  const [settingsRevision, setSettingsRevision] = useState<string | undefined>();
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsReloadToken, setSettingsReloadToken] = useState(0);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const settingsSaveLock = useRef(false);
  const [requests, setRequests] = useState<AdoptionRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getAdoptionApplicationsPage<AdoptionRequestSummary>(nextCursor);
      setRequests(current => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch { setListError("Não foi possível carregar a próxima página."); }
    finally { setLoadingMore(false); }
  }

  const [selectedSummary, setSelectedSummary] =
    useState<AdoptionRequestSummary | null>(null);
  const [selectedReq, setSelectedReq] = useState<AdoptionRequest | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [activeReviewStep, setActiveReviewStep] = useState(0);
  const detailRequestToken = useRef(0);
  const reviewMainRef = useRef<HTMLDivElement>(null);

  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: "pending" | "approved" | "rejected";
    req: AdoptionRequestSummary | null;
  }>({
    isOpen: false,
    type: "approved",
    req: null,
  });

  const [successInfo, setSuccessInfo] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  }>({
    isOpen: false,
    title: "",
    message: "",
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [operationError, setOperationError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getSystemSettings().then((settings) => {
      if (active) { setAllowsNewRequests(settings.acceptingApplications); setSettingsRevision(settings.revision); }
    }).catch((error: unknown) => {
      if (active) setSettingsError(error instanceof ApiError
        ? error.message
        : "Não foi possível carregar a disponibilidade das solicitações.");
    });
    return () => { active = false; };
  }, [settingsReloadToken]);

  async function handleAvailabilityChange(acceptingApplications: boolean) {
    if (allowsNewRequests === null || settingsSaveLock.current) return;
    settingsSaveLock.current = true;
    setIsSavingSettings(true);
    setSettingsError(null);
    try {
      const settings = await updateSystemSettings(acceptingApplications, settingsRevision);
      setSettingsRevision(settings.revision);
      setAllowsNewRequests(settings.acceptingApplications);
    } catch (error: unknown) {
      setSettingsError(error instanceof ApiError
        ? error.message
        : "Não foi possível salvar a disponibilidade. Tente novamente.");
    } finally {
      settingsSaveLock.current = false;
      setIsSavingSettings(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      try {
        const page = await getAdoptionApplicationsPage<AdoptionRequestSummary>();
        const data = page.items;
        if (active) setNextCursor(page.nextCursor);
        const sortedData = [...data].sort((a, b) => {
          if (a.status === "pending" && b.status !== "pending") return -1;
          if (a.status !== "pending" && b.status === "pending") return 1;

          const timeA = a.submittedAt ? Date.parse(a.submittedAt) : 0;
          const timeB = b.submittedAt ? Date.parse(b.submittedAt) : 0;
          return timeB - timeA;
        });
        if (active) setRequests(sortedData);
      } catch {
        if (active) setListError("Não foi possível carregar as solicitações.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchRequests();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const handleConfirmAction = async () => {
    if (!actionModal.req?.id || isUpdatingStatus) return;
    const { id, nome_adotante } = actionModal.req;
    const { type } = actionModal;
    setIsUpdatingStatus(true);

    try {
      const update = await updateAdoptionStatus(id, type, actionModal.req.revision);
      const updatedFields = {
        status: update.status,
        revision: update.revision,
        expiresAt: update.expiresAt,
      };

      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updatedFields } : r)),
      );
      setSelectedSummary((current) =>
        current?.id === id ? { ...current, ...updatedFields } : current,
      );
      setSelectedReq((current) =>
        current?.id === id ? { ...current, ...updatedFields } : current,
      );
      setActionModal({ isOpen: false, type: "approved", req: null });

      setSuccessInfo({
        isOpen: true,
        title:
          type === "pending"
            ? "Solicitação reaberta"
            : type === "approved"
              ? "Adoção Aprovada!"
              : "Solicitação Reprovada",
        message:
          type === "pending"
            ? `A solicitação de ${nome_adotante} voltou para Pendente. O prazo de exclusão foi mantido: ${formatDate(update.expiresAt)}.`
            : type === "approved"
              ? `O status de ${nome_adotante} foi alterado para Aprovado.`
              : `O status de ${nome_adotante} foi alterado para Reprovado.`,
      });
    } catch (error: unknown) {
      setActionModal({ isOpen: false, type: "approved", req: null });
      setOperationError(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o status da solicitação.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    if (status === "approved")
      return (
        <Badge variant="success" size="sm">
          Aprovado
        </Badge>
      );
    if (status === "rejected")
      return (
        <Badge variant="danger" size="sm">
          Reprovado
        </Badge>
      );
    return (
      <Badge variant="outline" size="sm">
        Pendente
      </Badge>
    );
  };

  const formatDate = (timestamp?: string) => {
    if (!timestamp) return "Data desconhecida";
    try {
      return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(timestamp));
    } catch {
      return "Data inválida";
    }
  };

  const getWhatsAppLink = (phone?: string, name?: string) => {
    if (!phone) return "";
    const cleanPhone = phone.replace(/\D/g, "");

    let finalPhone = cleanPhone;
    if (cleanPhone.length === 10 || cleanPhone.length === 11) {
      finalPhone = `55${cleanPhone}`;
    }

    const message = encodeURIComponent(
      `Olá ${name || "Candidato"}, sou do Abrigo do Wlad e estou entrando em contato sobre a sua solicitação de adoção.`,
    );
    return `https://wa.me/${finalPhone}?text=${message}`;
  };

  const openReview = async (requestSummary: AdoptionRequestSummary) => {
    const requestToken = ++detailRequestToken.current;
    setSelectedSummary(requestSummary);
    setSelectedReq(null);
    setDetailError(null);
    setActiveReviewStep(0);

    try {
      const detail = await getAdoptionApplication<AdoptionRequest>(
        requestSummary.id,
      );
      if (detailRequestToken.current === requestToken) setSelectedReq(detail);
    } catch (requestError: unknown) {
      if (detailRequestToken.current !== requestToken) return;
      setDetailError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível carregar a ficha.",
      );
    }
  };

  const closeReview = () => {
    detailRequestToken.current += 1;
    setSelectedSummary(null);
    setSelectedReq(null);
    setDetailError(null);
    setActiveReviewStep(0);
  };

  const changeReviewStep = (step: number) => {
    setActiveReviewStep(step);
    reviewMainRef.current?.scrollTo({ top: 0 });
  };

  const openPrintView = (id: string) => {
    window.open(
      `/admin/adoptions/${encodeURIComponent(id)}/print`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const selectedStatus =
    selectedReq?.status ?? selectedSummary?.status ?? "pending";
  const selectedExpiration = getExpirationPresentation(
    selectedReq?.expiresAt ?? selectedSummary?.expiresAt,
  );
  const selectedWhatsAppLink = getWhatsAppLink(
    selectedReq?.telefone ?? selectedSummary?.telefone,
    selectedReq?.nome_adotante ?? selectedSummary?.nome_adotante,
  );
  const reviewSteps = getAdoptionReviewSteps(selectedReq ?? undefined);
  const currentReviewStep = reviewSteps[activeReviewStep] ?? reviewSteps[0];

  return (
    <div className={`${containerStyles.container} ${styles.container}`}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>Solicitações de Adoção</h1>
          <p className={styles.subtitle}>
            Gerencie e avalie os formulários dos candidatos a adotantes.
          </p>
        </div>
        <div className={styles.requestSettingGroup}>
          <div className={styles.requestSetting}>
            <label
              id="allow-new-requests-label"
              htmlFor="allow-new-requests-toggle"
              className={styles.requestSettingLabel}
            >
              Permitir novas solicitações
            </label>
            <Toggle
              id="allow-new-requests-toggle"
              checked={allowsNewRequests ?? false}
              onCheckedChange={(checked) => void handleAvailabilityChange(checked)}
              disabled={allowsNewRequests === null || isSavingSettings}
              aria-busy={isSavingSettings || (allowsNewRequests === null && !settingsError)}
              size="sm"
              aria-labelledby="allow-new-requests-label"
            />
          </div>
          {settingsError ? (
            <div className={styles.requestSettingError} role="alert">
              <p>{settingsError}</p>
              {allowsNewRequests === null && (
                <Button
                  size="sm"
                  variant="text"
                  onClick={() => {
                    setSettingsError(null);
                    setSettingsReloadToken((token) => token + 1);
                  }}
                >
                  Tentar novamente
                </Button>
              )}
            </div>
          ) : (
            <span className={styles.requestSettingStatus} role="status">
              {isSavingSettings ? "Salvando..." : allowsNewRequests === null ? "Carregando..." : null}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <p style={{ color: "var(--text-muted)" }}>Buscando solicitações...</p>
      ) : listError ? (
        <EmptyState
          role="alert"
          size="lg"
          icon={<Lucide.CircleAlert />}
          title={listError}
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Lucide.RefreshCw size={16} aria-hidden="true" />}
              onClick={() => {
                setLoading(true);
                setListError(null);
                setReloadToken((token) => token + 1);
              }}
            >
              Tentar novamente
            </Button>
          }
        />
      ) : requests.length === 0 ? (
        <EmptyState
          size="lg"
          icon={<Lucide.Inbox />}
          title="Nenhuma solicitação de adoção pendente."
        />
      ) : (
        <div className={styles.listContainer}>
          {requests.map((req) => {
            const expiration = getExpirationPresentation(req.expiresAt);
            const isPending =
              req.status !== "approved" && req.status !== "rejected";
            const reviewActionLabel = isPending
              ? "Revisar solicitação"
              : "Consultar análise";

            return (
              <Card key={req.id} size="sm" className={styles.card}>
                <CardBody className={styles.cardBody}>
                  <CardContent className={styles.cardInfo}>
                    <div className={styles.cardHeading}>
                      <div className={styles.applicantName}>
                        {req.nome_adotante || "Candidato Sem Nome"}
                        {getStatusBadge(req.status)}
                      </div>
                      {expiration && (
                        <Badge
                          className={styles.expirationBadge}
                          variant={expiration.variant}
                          size="sm"
                          leftIcon={<Lucide.Clock size={14} />}
                          title={expiration.title}
                        >
                          {expiration.label}
                        </Badge>
                      )}
                    </div>
                    <div className={styles.detailsRow}>
                      <div className={styles.detailItem}>
                        <Lucide.Dog size={16} />
                        <span>
                          {req.animal_especifico || "Qualquer cãozinho"}
                        </span>
                      </div>

                      <Separator orientation="vertical" />
                      {/* Link para o whatsapp no telefone */}
                      {req.telefone ? (
                        <a
                          href={getWhatsAppLink(
                            req.telefone,
                            req.nome_adotante,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${styles.detailItem} ${styles.wppLink}`}
                          title="Chamar no WhatsApp"
                        >
                          <Lucide.MessageCircle size={16} />
                          <span>{req.telefone}</span>
                        </a>
                      ) : (
                        <div className={styles.detailItem}>
                          <Lucide.Phone size={16} />
                          <span>Sem telefone</span>
                        </div>
                      )}

                      <Separator orientation="vertical" />
                      <div className={styles.detailItem}>
                        <Lucide.Calendar size={16} />
                        <span>{formatDate(req.submittedAt)}</span>
                      </div>
                    </div>
                  </CardContent>
                </CardBody>

                <Separator />
                <CardFooter className={styles.cardActions}>
                  <div className={styles.utilityActions}>
                    <Button
                      variant={isPending ? "primary" : "secondary"}
                      size="sm"
                      className={`${styles.reviewButton} ${isPending ? styles.reviewButtonPending : ""}`}
                      leftIcon={<Lucide.ClipboardCheck size={18} />}
                      rightIcon={<Lucide.ChevronUp size={16} />}
                      onClick={() => void openReview(req)}
                      aria-label={`${reviewActionLabel} de ${req.nome_adotante || "candidato"}`}
                    >
                      {reviewActionLabel}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className={styles.printCardButton}
                      onClick={() => openPrintView(req.id)}
                      aria-label={`Imprimir ficha de ${req.nome_adotante || "candidato"}`}
                      title="Imprimir ficha"
                    >
                      <Lucide.Printer size={17} />
                    </Button>
                  </div>

                  {!isPending && expiration && !expiration.expired && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Lucide.Undo2 size={16} />}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setActionModal({ isOpen: true, type: "pending", req })
                      }
                    >
                      Reconsiderar
                    </Button>
                  )}
                  {isPending && (
                    <div className={styles.decisionActions}>
                      <Button
                        size="sm"
                        variant="success"
                        className={`${styles.actionBtn} ${styles.approveBtn}`}
                        leftIcon={<Lucide.Check size={16} />}
                        onClick={() =>
                          setActionModal({
                            isOpen: true,
                            type: "approved",
                            req,
                          })
                        }
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        className={`${styles.actionBtn} ${styles.rejectBtn}`}
                        leftIcon={<Lucide.XCircle size={16} />}
                        onClick={() =>
                          setActionModal({
                            isOpen: true,
                            type: "rejected",
                            req,
                          })
                        }
                      >
                        Reprovar
                      </Button>
                    </div>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(selectedSummary)}
        onOpenChange={(open) => !open && closeReview()}
      >
        <DialogContent
          size="xl"
          layout="structured"
          mobileMode="fullscreen"
          className={selectedReq ? styles.workspaceDialog : undefined}
        >
          <DialogHeader className={styles.workspaceHeader}>
            <div className={styles.workspaceHeaderMain}>
              <div className={styles.workspaceIdentity}>
                <span className={styles.workspaceEyebrow}>
                  Revisão da solicitação
                </span>
                <div className={styles.workspaceTitleRow}>
                  <DialogTitle className={styles.workspaceTitle}>
                    {selectedSummary?.nome_adotante || "Candidato sem nome"}
                  </DialogTitle>
                  {getStatusBadge(selectedStatus)}
                </div>
                <DialogDescription className={styles.workspaceMeta}>
                  <span>
                    <Lucide.Dog size={15} aria-hidden="true" />
                    {selectedSummary?.animal_especifico || "Qualquer cãozinho"}
                  </span>
                  <span>
                    <Lucide.Calendar size={15} aria-hidden="true" />
                    {formatDate(selectedSummary?.submittedAt)}
                  </span>
                  {selectedExpiration && (
                    <span title={selectedExpiration.title}>
                      <Lucide.Clock size={15} aria-hidden="true" />
                      {selectedExpiration.label}
                    </span>
                  )}
                </DialogDescription>
              </div>

              {selectedSummary && (
                <div
                  className={styles.workspaceUtilities}
                  role="toolbar"
                  aria-label="Ações da ficha"
                >
                  {selectedWhatsAppLink && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Lucide.MessageCircle size={17} />}
                      onClick={() =>
                        window.open(
                          selectedWhatsAppLink,
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                      title="Conversar pelo WhatsApp"
                    >
                      WhatsApp
                    </Button>
                  )}
                  {selectedReq?.email && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Lucide.Mail size={17} />}
                      onClick={() => {
                        window.location.href = `mailto:${selectedReq.email}`;
                      }}
                      title="Enviar e-mail"
                    >
                      E-mail
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => openPrintView(selectedSummary.id)}
                    aria-label="Imprimir ficha"
                    title="Imprimir ficha"
                  >
                    <Lucide.Printer size={17} />
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>

          <DialogBody scrollable={false} className={styles.workspaceBody}>
            {detailError && selectedSummary ? (
              <div className={styles.detailState}>
                <Card variant="callout" tone="danger" size="sm">
                  <CardBody>
                    <CardHeader>
                      <CardTitle>Não foi possível carregar a ficha</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p>{detailError}</p>
                    </CardContent>
                  </CardBody>
                </Card>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Lucide.RefreshCw size={16} aria-hidden="true" />}
                  onClick={() => void openReview(selectedSummary)}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : !selectedReq ? (
              <div
                className={styles.loadingState}
                role="status"
                aria-live="polite"
              >
                <span>Carregando respostas...</span>
                <div className={styles.skeletonGrid} aria-hidden="true">
                  {[0, 1, 2, 3].map((item) => (
                    <div key={item} className={styles.skeletonItem}>
                      <Skeleton className={styles.skeletonLabel} />
                      <Skeleton className={styles.skeletonValue} />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.workspaceLayout}>
                <ReviewSectionNavigation
                  steps={reviewSteps}
                  activeStep={activeReviewStep}
                  onStepChange={changeReviewStep}
                />
                <div
                  ref={reviewMainRef}
                  className={styles.workspaceMain}
                  role="region"
                  aria-labelledby="active-review-section-title"
                  tabIndex={-1}
                >
                  <div className={styles.workspaceSectionHeader}>
                    <div>
                      <span className={styles.workspaceSectionEyebrow}>
                        Seção {activeReviewStep + 1} de{" "}
                        {reviewSteps.length}
                      </span>
                      <h3 id="active-review-section-title">
                        {currentReviewStep.label}
                      </h3>
                    </div>
                    <Badge variant="outline" size="sm">
                      {currentReviewStep.fields.length} respostas
                    </Badge>
                  </div>
                  <div className={styles.stepBody}>
                    <AdoptionDetailsSection
                      application={selectedReq}
                      step={currentReviewStep}
                    />
                  </div>
                </div>
              </div>
            )}
          </DialogBody>

          {selectedReq && (
            <DialogFooter className={styles.workspaceFooter}>
              <div className={styles.workspaceFooterNavigation}>
                <span className={styles.workspaceFooterProgress}>
                  {activeReviewStep + 1} / {reviewSteps.length}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Lucide.ArrowLeft size={17} />}
                  disabled={activeReviewStep === 0}
                  onClick={() =>
                    changeReviewStep(Math.max(0, activeReviewStep - 1))
                  }
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  size="sm"
                  rightIcon={<Lucide.ArrowRight size={17} />}
                  disabled={
                    activeReviewStep === reviewSteps.length - 1
                  }
                  onClick={() =>
                    changeReviewStep(
                      Math.min(
                        reviewSteps.length - 1,
                        activeReviewStep + 1,
                      ),
                    )
                  }
                >
                  Próxima
                </Button>
              </div>

              {selectedStatus === "pending" ? (
                <div className={styles.workspaceDecisionActions}>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    leftIcon={<Lucide.XCircle size={16} />}
                    onClick={() =>
                      setActionModal({
                        isOpen: true,
                        type: "rejected",
                        req: selectedReq,
                      })
                    }
                  >
                    Reprovar
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    size="sm"
                    leftIcon={<Lucide.Check size={16} />}
                    onClick={() =>
                      setActionModal({
                        isOpen: true,
                        type: "approved",
                        req: selectedReq,
                      })
                    }
                  >
                    Aprovar
                  </Button>
                </div>
              ) : (
                <div className={styles.workspaceCompletedState}>
                  <span>Análise concluída</span>
                  {getStatusBadge(selectedStatus)}
                  {selectedExpiration && !selectedExpiration.expired && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Lucide.Undo2 size={16} />}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setActionModal({
                          isOpen: true,
                          type: "pending",
                          req: selectedReq,
                        })
                      }
                    >
                      Reconsiderar
                    </Button>
                  )}
                </div>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmModal
        isOpen={actionModal.isOpen}
        onClose={() =>
          setActionModal({ isOpen: false, type: "approved", req: null })
        }
        onConfirm={handleConfirmAction}
        title={
          actionModal.type === "pending"
            ? "Reconsiderar decisão"
            : actionModal.type === "approved"
              ? "Aprovar Solicitação"
              : "Reprovar Solicitação"
        }
        confirmText={
          actionModal.type === "pending"
            ? "Sim, reconsiderar"
            : actionModal.type === "approved"
              ? "Sim, Aprovar"
              : "Sim, Reprovar"
        }
        confirmingText="Atualizando..."
        isConfirming={isUpdatingStatus}
        isDestructive={actionModal.type === "rejected"}
        tone={actionModal.type === "approved" ? "success" : "neutral"}
        message={
          <>
            Tem certeza que deseja{" "}
            <strong>
              {actionModal.type === "pending"
                ? "RECONSIDERAR"
                : actionModal.type === "approved"
                  ? "APROVAR"
                  : "REPROVAR"}
            </strong>{" "}
            a solicitação de <strong>{actionModal.req?.nome_adotante}</strong>?
            {actionModal.type === "pending"
              ? ` Ela voltará para Pendente, mantendo o prazo de exclusão definido pela primeira decisão: ${formatDate(actionModal.req?.expiresAt)}.`
              : " Os dados serão excluídos em até 7 dias, respeitando o prazo original de 30 dias desde o envio. Se já houve uma decisão, sua janela de exclusão será mantida."}
          </>
        }
      />

      {!loading && nextCursor && <Button type="button" variant="outline" disabled={loadingMore} onClick={() => void loadMore()}>
        {loadingMore ? "Carregando..." : "Carregar mais solicitações"}
      </Button>}

      <ErrorModal
        onReload={() => window.location.reload()}
        isOpen={operationError !== null}
        onClose={() => setOperationError(null)}
        message={operationError ?? undefined}
      />

      <SuccessModal
        isOpen={successInfo.isOpen}
        onClose={() =>
          setSuccessInfo({ isOpen: false, title: "", message: "" })
        }
        title={successInfo.title}
        message={successInfo.message}
      />
    </div>
  );
}
