import { useHref, useLinkClickHandler } from "react-router";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@jaci/ui/Button";
import { Card } from "@jaci/ui/Card";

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
    <main className={styles.page}>
      <article className={styles.article} aria-labelledby="about-title">
        <header>
          <BannerFrame framedOnMobile>
            <div className={styles.opening}>
              <div className={styles.openingCopy}>
                <h1 id="about-title">A história do Abrigo do Wlad</h1>
                <p className={styles.description}>
                  Em <time dateTime="2012">2012</time>, o quintal da família de
                  Wladimir Cruz, no Morumbi, virou abrigo para cães resgatados.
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
            </div>
          </BannerFrame>
        </header>

        <div className={styles.story}>
          <section className={styles.chapter} aria-labelledby="history-origin-title">
            <h2 id="history-origin-title">O quintal onde tudo começou</h2>
            <div className={styles.prose}>
              <p>
                Para o Sr. Bene, bastava encontrar um cão perdido para acolhê-lo
                em casa. Com o tempo, ele passou a apoiar outros protetores,
                cedendo parte de sua casa como lar temporário para cães
                resgatados.
              </p>
              <p>
                Inspirado pelo pai, Wladimir deixou um emprego estável e bem
                remunerado em <time dateTime="2012">2012</time> e começou a
                resgatar cães. O quintal da família passou a acolher cada vez
                mais animais abandonados. Assim nasceu o Abrigo do Wlad.
              </p>
            </div>
          </section>

          <section className={styles.chapter} aria-labelledby="history-space-title">
            <h2 id="history-space-title">Como o abrigo cresceu</h2>
            <p className={styles.prose}>
              À medida que o acolhimento cresceu, o espaço se deteriorou. O
              abrigo precisava de melhorias para oferecer conforto e segurança
              aos cães, especialmente aos que permaneceriam ali.
            </p>
            <dl className={`${styles.milestones} ${styles.prose}`}>
              <div>
                <dt><time dateTime="2020">2020</time></dt>
                <dd>
                  Com a ajuda de amigos e de projetos de arrecadação, começou a
                  obra no terreno ao lado. Ela previa espaços para cães idosos
                  e com necessidades especiais, além de áreas de quarentena e
                  medicação.
                </dd>
              </div>
              <div>
                <dt><time dateTime="2021">2021</time></dt>
                <dd>
                  Começaram as melhorias na área original, com reparos em pisos
                  e infiltrações, reorganização dos ambientes e instalação de
                  novos portões, telas e telhado.
                </dd>
              </div>
            </dl>
          </section>

          <section className={styles.chapter} aria-labelledby="history-support-title">
            <h2 id="history-support-title">Como o cuidado se mantém</h2>
            <p className={styles.prose}>
              O abrigo funciona com recursos limitados. Além de ração e água,
              o orçamento cobre equipe, energia, manutenção, medicamentos,
              atendimento veterinário e internações. Wladimir arca com todos
              os custos dos cães que ele próprio resgata.
            </p>
            <Card size="sm" className={styles.projectCard}>
              {projectImage && (
                <picture className={styles.projectMedia}>
                  <source
                    media="(min-width: 769px)"
                    srcSet={projectDesktopImageSrcSet}
                    sizes="17rem"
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
                <h3>Projeto Tampinhas</h3>
                <p>
                  O abrigo arrecada tampinhas plásticas e outros materiais de
                  polipropileno e os vende para empresas recicladoras. O valor
                  arrecadado ajuda a custear as obras e o cuidado dos cães.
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
        </div>
      </article>
    </main>
  );
}
