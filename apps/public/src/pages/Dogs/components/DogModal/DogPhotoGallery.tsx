import { useRef, useState } from "react";
import { Maximize, PawPrint, X } from "lucide-react";
import { Button } from "@jaci/ui/Button";
import { Carousel } from "@jaci/ui/Carousel";
import { CarouselNavigation } from "@jaci/ui/CarouselNavigation";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@jaci/ui/Dialog";
import { getOptimizedImageUrl } from "@abrigo/media/cloudinary";
import simbaImage from "@/assets/images/simba.jpg";
import type { Dog } from "@/types/dogs";
import styles from "./DogPhotoGallery.module.css";

function ViewerPhoto({ original, preview, label }: { original: string; preview: string; label: string }) {
  const [originalLoaded, setOriginalLoaded] = useState(false);

  return (
    <div className={styles.viewerSlide}>
      <img src={preview} alt={label} className={styles.viewerPhoto} decoding="async" />
      {original !== preview && (
        <img
          src={original}
          alt=""
          className={styles.viewerOriginal}
          data-loaded={originalLoaded || undefined}
          decoding="async"
          onLoad={() => setOriginalLoaded(true)}
        />
      )}
    </div>
  );
}

export function DogPhotoGallery({ dog, isDesktop }: { dog: Dog; isDesktop: boolean }) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const useDevPhoto = import.meta.env.PUBLIC_DEV_TOOLS;
  const photos = useDevPhoto ? [simbaImage, simbaImage] : (dog.fotos || []);
  const hasMultiplePhotos = photos.length > 1;
  const previewPhotos = photos.map((photo) =>
    getOptimizedImageUrl(photo, { width: 1400, height: 1400, crop: "limit" }),
  );
  const photoName = useDevPhoto ? "Simba" : dog.nome;
  const photoLabels = photos.map((_, index) => `Foto ${index + 1} de ${photoName}`);
  const navigationLabels = {
    "aria-label": `Navegação das fotos de ${dog.nome}`,
    previousLabel: "Ver foto anterior",
    nextLabel: "Ver próxima foto",
  };

  if (!photos.length) {
    return <div className={styles.gallery}><PawPrint size={48} aria-hidden="true" /></div>;
  }

  const showExpandInNavigation = isDesktop && hasMultiplePhotos;
  const expandButton = (
    <DialogTrigger asChild>
      <Button
        ref={expandButtonRef}
        type="button"
        variant="ghost"
        size="icon"
        blur={!showExpandInNavigation}
        className={showExpandInNavigation ? styles.expandButton : styles.standaloneExpandButton}
        aria-label="Ampliar foto"
        title="Ampliar foto"
      >
        <Maximize size={18} aria-hidden="true" />
      </Button>
    </DialogTrigger>
  );

  return (
    <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
      <div className={styles.gallery}>
        <Carousel
          draggable={hasMultiplePhotos}
          onSlideTap={() => setViewerOpen(true)}
          render={preview => (
            <>
              <div className={styles.previewControls}>
                {hasMultiplePhotos && (
                  <CarouselNavigation
                    {...navigationLabels}
                    api={preview}
                    className={styles.previewNavigation}
                    size={isDesktop ? "md" : "sm"}
                    showDots={isDesktop}
                    itemLabels={photoLabels}
                    dotsLabel={`Escolher foto de ${dog.nome}`}
                    trailingAction={showExpandInNavigation ? expandButton : undefined}
                  />
                )}
                {!showExpandInNavigation && expandButton}
              </div>

              <DialogContent
                size="fullscreen"
                className={styles.viewer}
                aria-describedby={undefined}
                onCloseAutoFocus={event => {
                  event.preventDefault();
                  expandButtonRef.current?.focus({ preventScroll: true });
                }}
              >
                <header className={styles.viewerHeader}>
                  <DialogTitle>{dog.nome}</DialogTitle>
                  <DialogClose asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={styles.closeButton}
                      aria-label="Fechar galeria de fotos"
                    >
                      <X size={20} aria-hidden="true" />
                    </Button>
                  </DialogClose>
                </header>
                <Carousel
                  controlsPlacement="below"
                  initialPage={preview.page}
                  onPageChange={preview.goTo}
                  draggable={hasMultiplePhotos}
                  renderInactiveSlide={index => (
                    <img src={previewPhotos[index]} alt="" className={styles.viewerPhoto} decoding="async" />
                  )}
                  render={viewer => hasMultiplePhotos && (
                    <CarouselNavigation
                      {...navigationLabels}
                      api={viewer}
                      size="md"
                      showDots={false}
                      className={styles.viewerNavigation}
                    />
                  )}
                >
                  {photos.map((photo, index) => (
                    <ViewerPhoto
                      key={index}
                      original={photo}
                      preview={previewPhotos[index]}
                      label={photoLabels[index]}
                    />
                  ))}
                </Carousel>
              </DialogContent>
            </>
          )}
        >
          {previewPhotos.map((photo, index) => (
            <img
              key={index}
              src={photo}
              alt={photoLabels[index]}
              className={styles.previewPhoto}
              decoding="async"
            />
          ))}
        </Carousel>
      </div>
    </Dialog>
  );
}
