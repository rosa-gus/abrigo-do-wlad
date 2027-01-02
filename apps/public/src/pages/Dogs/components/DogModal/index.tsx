import { useEffect, useRef, useState } from "react";
import * as Lucide from "lucide-react";
import { Link } from "react-router";
import type { Dog } from "@/types/dogs";
import styles from "./DogModal.module.css";
import { ApproximateAge } from "@jaci/ui/ApproximateAge";
import { Button } from "@jaci/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@jaci/ui/Dialog";
import { Separator } from "@jaci/ui/Separator";
import { ExternalLink } from "@/components/common/ExternalLink";
import { Card, CardBody, CardContent, CardIcon, CardTitle } from "@jaci/ui/Card";
import { ScrollArea } from "@jaci/ui/ScrollArea";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useSystemSettings } from "@/hooks/useSystemSettings";
import { analytics } from "@/utils/analytics";
import { shareDogProfile } from "@/utils/shareDog";
import { DogPhotoGallery } from "./DogPhotoGallery";

interface ModalProps {
  dog: Dog | null;
  isOpen: boolean;
  onClose: () => void;
}

function DogAdoptionAction({ dogName }: { dogName: string }) {
  const { settings } = useSystemSettings();
  const isPaused = settings?.acceptingApplications === false;
  const label = (
    <>
      <Lucide.Heart className={styles.interestHeart} size={18} aria-hidden="true" />
      Tenho interesse em adotar
    </>
  );

  return (
    <footer className={styles.footer}>
      {isPaused ? (
        <button type="button" className={styles.interestLink} disabled>
          {label}
        </button>
      ) : (
        <Link
          to={`/beta/formulario?pet=${encodeURIComponent(dogName)}`}
          className={styles.interestLink}
          onClick={() => analytics.trackConversionIntent("adopt_form")}
        >
          {label}
        </Link>
      )}
      <p className={styles.adoptionNotice} role="status">
        {isPaused && "As solicitações de adoção estão temporariamente pausadas."}
      </p>
    </footer>
  );
}

export function DogModal({ dog: parentDog, isOpen, onClose }: ModalProps) {
  const isDesktop = useIsDesktop();

  const [prevParentDog, setPrevParentDog] = useState<Dog | null>(parentDog);
  const [displayedDog, setDisplayedDog] = useState<Dog | null>(parentDog);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const feedbackTimerRef = useRef<number | null>(null);

  if (parentDog && parentDog !== prevParentDog) {
    setPrevParentDog(parentDog);
    setDisplayedDog(parentDog);
  }

  const dog = displayedDog;

  useEffect(() => {
    setIsSharing(false);
    setShareFeedback("idle");
  }, [dog?.id, isOpen]);

  useEffect(() => () => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
  }, []);

  if (!dog) return null;

  const handleClose = () => {
    onClose();
  };

  const showTemporaryShareFeedback = (feedback: "copied" | "error") => {
    setShareFeedback(feedback);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setShareFeedback("idle");
      feedbackTimerRef.current = null;
    }, 2500);
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const result = await shareDogProfile(dog);
      if (result === "copied") showTemporaryShareFeedback("copied");
      if (result !== "cancelled") {
        analytics.trackButtonClick("dog_share", {
          dog_id: dog.id,
          dog_name: dog.nome,
          method: result === "shared" ? "native" : "copy",
        });
      }
    } catch (error) {
      console.error("Erro ao compartilhar o perfil do cachorro:", error);
      showTemporaryShareFeedback("error");
    } finally {
      setIsSharing(false);
    }
  };

  const gallery = <DogPhotoGallery key={dog.id} dog={dog} isDesktop={isDesktop} />;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent size="fullscreen-mobile" className={styles.modalContent}>
        <DialogDescription className={styles.visuallyHidden}>
          Detalhes do cachorro {dog.nome}, <ApproximateAge value={dog.idade} />, {dog.sexo}.
        </DialogDescription>
        <div className={styles.profileActions}>
          <Button
            type="button"
            variant="ghost"
            shape="circle"
            onClick={() => void handleShare()}
            disabled={isSharing}
            aria-label={isSharing ? "Compartilhando" : "Compartilhar"}
            title="Compartilhar"
          >
            <Lucide.Share2 size={18} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            shape="circle"
            onClick={handleClose}
            aria-label={`Fechar detalhes de ${dog.nome}`}
          >
            <Lucide.X size={20} aria-hidden="true" />
          </Button>
        </div>

        {isDesktop && gallery}

        <div className={styles.details}>
          <ScrollArea className={styles.modalScrollArea} showScrollShadows>
            <div className={styles.scrollContent} role="region" aria-label="Perfil" tabIndex={0}>
              {!isDesktop && gallery}

              <div className={styles.profile}>
                <header className={styles.profileHeader}>
                  <span className={styles.greeting} aria-hidden="true">Oi, eu sou</span>
                  <DialogTitle className={styles.title}>{dog.nome}</DialogTitle>

                  <p className={styles.facts}>
                    <span>{dog.sexo}</span>
                    <Separator orientation="vertical" />
                    <ApproximateAge value={dog.idade} />
                  </p>
                  {dog.appearanceLabel && (
                    <p className={styles.characteristic}>
                      {dog.appearanceLabel}
                    </p>
                  )}
                  <p className={styles.health}>
                    <Lucide.BriefcaseMedical size={16} aria-hidden="true" />
                    <span>{dog.status}</span>
                  </p>
                  <p className={styles.shareFeedback} aria-live="polite">
                    {shareFeedback === "copied" && "Link copiado!"}
                    {shareFeedback === "error" &&
                      "Não foi possível compartilhar. Tente novamente."}
                  </p>
                </header>

                {dog.temperamento && (
                  <Card variant="callout" tone="info" size="sm" layout="inline" className={styles.temperament}>
                    <CardBody>
                      <CardIcon><Lucide.PawPrint size={24} aria-hidden="true" /></CardIcon>
                      <CardTitle>Temperamento</CardTitle>
                      <CardContent><p>{dog.temperamento}</p></CardContent>
                    </CardBody>
                  </Card>
                )}

                {dog.descricaoCompleta && (
                  <section className={styles.story}>
                    <h3>Minha história</h3>
                    <p>{dog.descricaoCompleta}</p>
                  </section>
                )}

                {dog.instaLink && (
                  <ExternalLink href={dog.instaLink} className={styles.instagramLink}>
                    <Lucide.Instagram size={16} aria-hidden="true" />
                    Veja mais {dog.sexo === "Fêmea" ? "da" : "do"} {dog.nome} no Instagram
                  </ExternalLink>
                )}
              </div>
            </div>
          </ScrollArea>

          <DogAdoptionAction dogName={dog.nome} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
