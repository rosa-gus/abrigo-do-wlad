import { BriefcaseMedical, ChevronRight, LoaderCircle, PawPrint } from "lucide-react";
import { ApproximateAge } from "@jaci/ui/ApproximateAge";
import { Card, CardTitle } from "@jaci/ui/Card";
import { Separator } from "@jaci/ui/Separator";
import { getOptimizedImageUrl } from "@abrigo/media/cloudinary";
import simbaImage from "@/assets/images/simba.jpg";
import { analytics } from "@/utils/analytics";
import { type Dog } from "@/types/dogs";
import styles from "./DogCard.module.css";

interface DogCardProps {
  data: Dog;
  onClick: () => void;
  isLoading?: boolean;
}

export function DogCard({ data, onClick, isLoading }: DogCardProps) {
  const dogImageUrl = import.meta.env.PUBLIC_DEV_TOOLS
    ? simbaImage
    : getOptimizedImageUrl(data.fotos[0], {
        width: 640,
        height: 800,
        quality: 75,
        crop: "fill",
        gravity: "auto",
      });

  const handleClick = () => {
    analytics.trackDogView(data.id, data.nome, data.idade, data.sexo);
    onClick();
  };

  return (
    <Card size="sm" className={styles.dogCard} aria-busy={isLoading}>
      {isLoading && (
        <div className={styles.loadingOverlay}>
          <LoaderCircle className={styles.spinner} size={48} aria-hidden="true" />
        </div>
      )}

      <div className={styles.portrait}>
        {dogImageUrl ? (
          <img src={dogImageUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <PawPrint size={48} aria-hidden="true" />
        )}
      </div>

      <CardTitle className={styles.dogTitle}>
        <span className={styles.greeting} aria-hidden="true">Oi, eu sou</span>
        {data.nome}
      </CardTitle>

      <div className={styles.details}>
        <p className={styles.facts}>
          <span>{data.sexo}</span>
          <Separator orientation="vertical" />
          <ApproximateAge value={data.idade} compact />
        </p>
        <p className={styles.health}>
          <BriefcaseMedical size={16} aria-hidden="true" />
          <span>{data.status}</span>
        </p>
        {data.temperamento && (
          <p className={styles.temperament}>{data.temperamento}</p>
        )}
        <button
          className={styles.cardAction}
          type="button"
          aria-haspopup="dialog"
          onClick={handleClick}
          disabled={isLoading}
        >
          <span>Conheça {data.nome}</span>
          <span className={styles.arrow} aria-hidden="true">
            <ChevronRight size={20} />
          </span>
        </button>
      </div>
    </Card>
  );
}
