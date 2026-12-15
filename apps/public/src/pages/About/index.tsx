import { useHref, useLinkClickHandler } from "react-router";
import { ArrowRight, Quote } from "lucide-react";
import { ButtonLink } from "@jaci/ui/Button";
import { Card, CardBody, CardContent, CardIcon, CardTitle } from "@jaci/ui/Card";

import { BannerFrame } from "@/components/Banner";
import { PageFeedback } from "@/components/PageFeedback";
import portrait from "@/assets/images/wlad.jpg";
import { getThirdPartyImage } from "@/utils/common";

import styles from "./About.module.css";

const projectPath = "/tampinhas";

function getProjectImage(width: number, aspectRatio: number) {
  return getThirdPartyImage("recycle.banner", {
    w: width,
    h: Math.round(width / aspectRatio),
    q: 88,
    crop: "center",
  })?.url;
}

function getProjectImageSrcSet(widths: number[], aspectRatio: number) {
  return widths.flatMap((width) => {
    const url = getProjectImage(width, aspectRatio);
    return url ? [`${url} ${width}w`] : [];
  }).join(", ");
}

const projectImage = getProjectImage(1152, 16 / 9);
const projectImageSrcSet = getProjectImageSrcSet([480, 768, 1152, 1536, 1920], 16 / 9);
const projectDesktopImageSrcSet = getProjectImageSrcSet([384, 768, 1152], 1);

export default function About() {
  const projectHref = useHref(projectPath);
  const handleProjectClick = useLinkClickHandler(projectPath);

  return (
    <main>
      <article className={styles.article} aria-labelledby="about-title">
        <section aria-labelledby="history-origin-title">
          <BannerFrame>
            <header className={styles.opening}>
              <div className={styles.openingCopy}>
                <h1 id="about-title">Como nasceu o Abrigo do Wlad</h1>
                <p className={styles.description}>
                  Conheça a história do abrigo e das pessoas que dedicam sua vida
                  ao cuidado de cães resgatados.
                </p>

                <h2 id="history-origin-title">Como tudo começou</h2>
                <p className={styles.lead}>
                  Em <time dateTime="2012">2012</time>, Wladimir Cruz deixou um
                  emprego fixo e bem remunerado para seguir o exemplo de seu pai,
                  Sr. Bene, que sempre ajudou pessoas e, especialmente, animais.
                </p>
              </div>

              <figure className={styles.portrait}>
                <img
                  src={portrait}
                  alt="Wladimir Cruz sentado com cães do abrigo no colo."
                  width={1600}
                  height={900}
                  fetchPriority="high"
                />
                <figcaption>Wladimir Cruz com cães do Abrigo do Wlad.</figcaption>
              </figure>
            </header>
          </BannerFrame>

          <div className={styles.reading}>
            <Card
              variant="callout"
              tone="info"
              size="sm"
              layout="inline"
              className={styles.highlight}
            >
              <CardBody>
                <CardIcon>
                  <Quote aria-hidden="true" />
                </CardIcon>
                <CardTitle>Sobre Sr. Bene</CardTitle>
                <CardContent>
                  <p>Bastava encontrar um cão perdido para acolhê-lo em casa.</p>
                </CardContent>
              </CardBody>
            </Card>
            <div className={styles.prose}>
              <p>
                Com o tempo, Sr. Bene passou a apoiar outros protetores, cedendo
                parte de sua casa como lar temporário para cães resgatados.
              </p>
              <p>
                Inspirado pelo pai e comprometido com a causa animal, Wladimir
                também começou a resgatar. Logo, o amplo quintal da família se
                tornou o lar temporário de muitos cães abandonados — e assim
                nasceu o Abrigo do Wlad.
              </p>
            </div>
          </div>
        </section>

        <section className={styles.reading} aria-labelledby="history-space-title">
          <h2 id="history-space-title">O espaço</h2>
          <div className={styles.prose}>
            <p>
              À medida que o trabalho de lar temporário cresceu, os recursos
              continuaram limitados. Os custos vão muito além de ração e água:
              equipe, energia, medicamentos, manutenção, atendimento
              veterinário e internações consomem grande parte do orçamento. Os
              cães resgatados pelo próprio Wladimir são custeados integralmente
              por ele.
            </p>
            <p>
              Com o passar dos anos, o espaço se deteriorou e deixou de atender
              adequadamente às necessidades de conforto e segurança dos
              animais, sobretudo daqueles que permanecerão no abrigo.
            </p>
          </div>
          <div className={styles.milestones}>
            <p>
              Com a ajuda de amigos e de projetos de arrecadação, uma obra foi
              iniciada em <time dateTime="2020">2020</time> no terreno ao lado
              para criar espaços destinados a cães idosos e com necessidades
              especiais, quarentena e medicação.
            </p>
            <p>
              Em <time dateTime="2021">2021</time>, começaram as melhorias na
              área antiga, com reparos em pisos e infiltrações, reorganização
              dos ambientes e instalação de novos portões, telas e telhado.
            </p>
          </div>
        </section>

        <section className={styles.project} aria-labelledby="history-support-title">
          <Card size="sm" className={styles.projectCard}>
            {projectImage && (
              <picture className={styles.projectMedia}>
                <source
                  media="(min-width: 769px)"
                  srcSet={projectDesktopImageSrcSet}
                  sizes="24rem"
                />
                <img
                  src={projectImage}
                  srcSet={projectImageSrcSet}
                  sizes="(max-width: 46rem) calc(100vw - 3rem - 2px), calc(43rem - 2px)"
                  alt=""
                  width={1152}
                  height={648}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            )}
            <div className={styles.projectCopy}>
              <h2 id="history-support-title">Captação de recursos</h2>
              <p>
                Um dos projetos criados para arrecadar recursos foi a
                reciclagem de tampinhas plásticas. A iniciativa coleta
                tampas e outros materiais de polipropileno, que são
                vendidos a empresas recicladoras. O valor arrecadado
                contribui para as obras e para o cuidado dos animais.
              </p>
              <ButtonLink
                href={projectHref}
                onClick={handleProjectClick}
                variant="secondary"
                rightIcon={<ArrowRight size={18} aria-hidden="true" />}
              >
                Conheça o Projeto Tampinhas
              </ButtonLink>
            </div>
          </Card>
        </section>

        <footer className={styles.articleFooter}>
          <PageFeedback pageId="sobre_nos" className={styles.feedback} />
        </footer>
      </article>
    </main>
  );
}
