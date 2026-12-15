import { useState, type ReactNode } from "react";
import {
  getOptimizedImageUrl,
  getResponsiveImageSrcSet,
} from "@abrigo/media/cloudinary";
import styles from "./Banner.module.css";

const DESKTOP_BANNER_SIZE = { width: 1920, height: 640 } as const;
const MOBILE_BANNER_SIZE = { width: 768, height: 432 } as const;

export function BannerFrame({
  children,
  framedOnMobile = false,
}: {
  children: ReactNode;
  framedOnMobile?: boolean;
}) {
  return (
    <div className={styles.bannerFrame} data-framed-on-mobile={framedOnMobile || undefined}>
      {children}
    </div>
  );
}

type BannerProps = {
  image?: string;
  title: string;
  description: string;
  introAside?: ReactNode;
};

/**
 * Banner utilizado nas páginas internas do painel público.
 */
export default function Banner({ image, title, description, introAside }: BannerProps) {
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const desktopImage = getOptimizedImageUrl(image, {
    ...DESKTOP_BANNER_SIZE,
    quality: 80,
    crop: "fill",
    gravity: "auto",
  });
  const desktopImageSrcSet = getResponsiveImageSrcSet(
    image,
    [1280, DESKTOP_BANNER_SIZE.width],
    {
      ...DESKTOP_BANNER_SIZE,
      quality: 80,
      crop: "fill",
      gravity: "auto",
    },
  );
  const mobileImage = getOptimizedImageUrl(image, {
    ...MOBILE_BANNER_SIZE,
    quality: 80,
    crop: "fill",
    gravity: "auto",
  });
  const mobileImageSrcSet = getResponsiveImageSrcSet(
    image,
    [384, MOBILE_BANNER_SIZE.width],
    {
      ...MOBILE_BANNER_SIZE,
      quality: 80,
      crop: "fill",
      gravity: "auto",
    },
  );
  const imageReady = desktopImage === loadedImage;

  return (
    <BannerFrame framedOnMobile>
      <section className={styles.bannerContent}>
        <div className={styles.banner} data-image-ready={imageReady}>
          {desktopImage && (
            <picture key={desktopImage} className={styles.bannerBackground} aria-hidden="true">
              <source
                media="(max-width: 768px)"
                srcSet={mobileImageSrcSet || mobileImage}
                sizes="calc(100vw - 3rem - 2px)"
              />
              <img
                src={desktopImage}
                srcSet={desktopImageSrcSet || undefined}
                sizes="(min-width: 1264px) 1166px, calc(100vw - 6rem - 2px)"
                width={DESKTOP_BANNER_SIZE.width}
                height={DESKTOP_BANNER_SIZE.height}
                alt=""
                decoding="async"
                fetchPriority="high"
                onLoad={() => setLoadedImage(desktopImage)}
                onError={() => setLoadedImage(null)}
              />
            </picture>
          )}
          <div className={styles.bannerHeading}>
            <h1 className={styles.bannerTitle}>{title}</h1>
            <p className={styles.bannerDescription}>{description}</p>
          </div>
        </div>
        {introAside && <div className={styles.bannerAside}>{introAside}</div>}
      </section>
    </BannerFrame>
  );
}
