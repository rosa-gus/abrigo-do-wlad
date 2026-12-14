import { useEffect, useRef, useState } from "react";
import * as Lucide from "lucide-react";
import { Link } from "react-router";
import { type Dog, CORES_MAP } from "@/types/dogs";
import styles from "./DogModal.module.css";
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
import { Carousel } from "@jaci/ui/Carousel";
import { CarouselNavigation } from "@jaci/ui/CarouselNavigation";
import { ScrollArea } from "@jaci/ui/ScrollArea";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { analytics } from "@/utils/analytics";
import { shareDogProfile } from "@/utils/shareDog";
import { getOptimizedImageUrl } from "@abrigo/media/cloudinary";
import { preloadDogImages } from "@/utils/common";

interface ModalProps {
  dog: Dog | null;
  isOpen: boolean;
  onClose: () => void;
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

  const photos = dog.fotos || [];
  const hasMultipleImages = photos.length > 1;
  const optimizedPhotos = photos.map((photo) =>
    getOptimizedImageUrl(photo, {
      width: 1400,
      height: 1400,
      quality: "auto",
      format: "auto",
      crop: "limit",
    })
  );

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

  const gallery = (
    <div className={styles.gallery}>
      {photos.length ? (
        <Carousel
          key={dog.id}
          render={api => hasMultipleImages && (
            <div className={styles.carouselButtons}>
              <CarouselNavigation
                api={api}
                size={isDesktop ? "md" : "sm"}
                showDots={isDesktop}
                itemLabels={photos.map(
                  (_, index) => `foto ${index + 1} de ${dog.nome}`,
                )}
                previousLabel="Ver foto anterior"
                nextLabel="Ver próxima foto"
                dotsLabel={`Escolher foto de ${dog.nome}`}
                aria-label={`Navegação das fotos de ${dog.nome}`}
              />
            </div>
          )}
        >
          {optimizedPhotos.map((photo, index) => (
            <img
              key={index}
              src={photo}
              alt={`${dog.nome} - foto ${index + 1}`}
              className={styles.carouselImage}
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => {
                const nextPhoto = optimizedPhotos[index + 1];
                if (nextPhoto) {
                  void preloadDogImages([nextPhoto]).catch(() => undefined);
                }
              }}
            />
          ))}
        </Carousel>
      ) : (
        <Lucide.PawPrint size={48} aria-hidden="true" />
      )}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent size="fullscreen-mobile" className={styles.modalContent}>
        <DialogDescription className={styles.visuallyHidden}>
          Detalhes do cachorro {dog.nome}, {dog.idade}, {dog.sexo}.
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
                    <span>{dog.idade}</span>
                  </p>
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

                {(dog.descricaoCompleta || dog.cor) && (
                  <section className={styles.story}>
                    {dog.descricaoCompleta && (
                      <>
                        <h3>Minha história</h3>
                        <p>{dog.descricaoCompleta}</p>
                      </>
                    )}
                    {dog.cor && (
                      <p className={styles.characteristic}>
                        {CORES_MAP[dog.cor] || dog.cor}
                      </p>
                    )}
                  </section>
                )}

                {dog.instaLink && (
                  <ExternalLink href={dog.instaLink} className={styles.instagramLink}>
                    <Lucide.Instagram size={16} aria-hidden="true" />
                    Ver no Instagram
                  </ExternalLink>
                )}
              </div>
            </div>
          </ScrollArea>

          <footer className={styles.footer}>
            <Link
              to={`/beta/formulario?pet=${encodeURIComponent(dog.nome)}`}
              className={styles.interestLink}
              onClick={() => analytics.trackConversionIntent("adopt_form")}
            >
              <Lucide.Heart className={styles.interestHeart} size={18} aria-hidden="true" />
              Tenho interesse em adotar
            </Link>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
