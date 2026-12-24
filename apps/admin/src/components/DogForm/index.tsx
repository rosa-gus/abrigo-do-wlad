import { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useDropzone } from "react-dropzone";
import { Images, PawPrint, Tags, UploadCloud, X } from "lucide-react";
import { Button } from "@jaci/ui/Button";
import { Checkbox } from "@jaci/ui/Checkbox";
import { Field, Input, Textarea } from "@jaci/ui/Field";
import * as SelectComponent from "@jaci/ui/Select";
import {
  DOG_HEALTH_STATUSES,
  DOG_TAGS,
  MAX_DOG_PHOTOS,
  MAX_DOG_TAGS,
  MAX_DOG_TEMPERAMENT_LENGTH,
  type DogDetailsInput,
  type DogAgeUnit,
  type DogInput,
  type DogProps,
  type DogTag,
} from "../../types/dogs";
import {
  dogAgeCategorySchema,
  dogHealthStatusSchema,
  dogInputSchema,
  dogInputWithPreservedAgeSchema,
  dogSexSchema,
  formatDogAge,
  parseDogAge,
} from "@abrigo/contracts/entities";
import { dogAgeReferenceDate } from "@abrigo/domain/dogs/profile";
import {
  deleteUploadedCloudinaryImage,
  DOG_IMAGE_ACCEPT,
  MAX_SOURCE_DOG_IMAGE_BYTES,
  uploadImageToCloudinary,
} from "../../services/cloudinary";
import type { PublicationStatus } from "@abrigo/contracts/entities";
import { PublicationActions, PublicationSection } from "../Publication";
import { SuccessModal } from "../SuccessModal";
import { ErrorModal } from "../ErrorModal"; // <-- Importação do ErrorModal
import { ConfirmModal } from "../ConfirmModal";
import { FormSection, FormShell } from "../FormShell";
import { areFormValuesEqual } from "../FormShell/changes";
import { resolveMockMediaUrl } from "../../mocks/media";
import styles from "./DogForm.module.css";

type DogPhoto =
  | { id: string; kind: "existing"; url: string }
  | { id: string; kind: "local"; file: File; previewUrl: string };

interface DogFormProps {
  initialData?: DogProps;
  onSubmit: (data: DogInput) => Promise<void>;
  title: string;
  buttonLabel: string;
}

function createDogDetailsInput(initialData?: DogProps): DogDetailsInput {
  return {
    publicationStatus: initialData?.publicationStatus ?? "draft",
    nome: initialData?.nome ?? "",
    idade: initialData?.idade ?? "",
    cateIdade: initialData?.cateIdade ?? "",
    sexo: initialData?.sexo ?? "",
    temperamento: initialData?.temperamento ?? "",
    tags: initialData?.tags ?? [],
    status: initialData?.status ?? "",
    cor: initialData?.cor ?? "",
    appearanceLabel: initialData?.appearanceLabel ?? "",
    instaLink: initialData?.instaLink ?? "",
    descricaoCompleta: initialData?.descricaoCompleta ?? "",
  };
}

function sanitizeAgeRange(value: string): string {
  const sanitized = value.replace(/[^\d-]/g, "");
  const separatorIndex = sanitized.indexOf("-");
  if (separatorIndex === -1) return sanitized.slice(0, 3);

  const minimum = sanitized.slice(0, separatorIndex).slice(0, 3);
  const maximum = sanitized.slice(separatorIndex + 1).replaceAll("-", "").slice(0, 3);
  return `${minimum}-${maximum}`;
}

export function DogForm({ initialData, onSubmit, title, buttonLabel }: DogFormProps) {
  const navigate = useNavigate();
  const initialAge = parseDogAge(initialData?.idade ?? "");
  const [ageRange, setAgeRange] = useState(initialAge?.range ?? "");
  const [ageUnit, setAgeUnit] = useState<DogAgeUnit>(initialAge?.unit ?? "anos");
  const initialReferenceDate = initialData?.ageEstimate?.estimatedOn ?? "";
  const [selectedReferenceDate, setSelectedReferenceDate] = useState(initialReferenceDate);
  const [useToday, setUseToday] = useState(!initialData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");

  // ESTADOS PARA OS MODAIS
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [savedStatus, setSavedStatus] = useState<PublicationStatus>("draft");
  const [errorInfo, setErrorInfo] = useState({ show: false, message: "" });
  const [photoPendingRemoval, setPhotoPendingRemoval] = useState<DogPhoto | null>(null);

  const localPreviewUrls = useRef(new Set<string>());
  const [photos, setPhotos] = useState<DogPhoto[]>(() =>
    (initialData?.fotos || []).map((url, index) => ({
      id: `existing-${index}-${url}`,
      kind: "existing",
      url,
    })),
  );

  const [formData, setFormData] = useState<DogDetailsInput>(() =>
    createDogDetailsInput(initialData)
  );

  const photoLimitReached = photos.length >= MAX_DOG_PHOTOS;
  const remainingPhotoSlots = Math.max(0, MAX_DOG_PHOTOS - photos.length);
  const selectedTags = formData.tags;
  const tagLimitReached = selectedTags.length >= MAX_DOG_TAGS;
  const initialPhotoUrls = initialData?.fotos ?? [];
  const currentExistingPhotoUrls = photos.flatMap(photo =>
    photo.kind === "existing" ? [photo.url] : []
  );
  const hasAgeEstimate = parseDogAge(formData.idade) !== null;
  const referenceDate = useToday ? dogAgeReferenceDate(new Date()) : selectedReferenceDate;
  const isDirty = !areFormValuesEqual(createDogDetailsInput(initialData), formData)
    || (hasAgeEstimate && referenceDate !== initialReferenceDate)
    || photos.some(photo => photo.kind === "local")
    || !areFormValuesEqual(initialPhotoUrls, currentExistingPhotoUrls);
  const legacyAge = initialData?.idade
    && !initialAge
    && !parseDogAge(formData.idade)
    ? initialData.idade
    : null;

  const updateAge = (range: string, unit: DogAgeUnit) => {
    setFormData(prev => ({ ...prev, idade: formatDogAge(range, unit) }));
  };

  const handleAgeRangeChange = (value: string) => {
    const range = sanitizeAgeRange(value);
    setAgeRange(range);
    updateAge(range, ageUnit);
  };

  const handleAgeUnitChange = (value: string) => {
    if (value !== "anos" && value !== "meses") return;
    setAgeUnit(value);
    updateAge(ageRange, value);
  };

  const normalizeAgeRange = () => {
    const [minimum, maximum] = ageRange.split("-");
    if (minimum && maximum === minimum) {
      setAgeRange(minimum);
      updateAge(minimum, ageUnit);
    }
  };

  useEffect(() => () => {
    localPreviewUrls.current.forEach(url => URL.revokeObjectURL(url));
    localPreviewUrls.current.clear();
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newPhotos = acceptedFiles.slice(0, remainingPhotoSlots).map((file) => {
      const previewUrl = URL.createObjectURL(file);
      localPreviewUrls.current.add(previewUrl);
      return { id: previewUrl, kind: "local" as const, file, previewUrl };
    });

    if (newPhotos.length > 0) {
      setPhotos(prev => [...prev, ...newPhotos].slice(0, MAX_DOG_PHOTOS));
    }
  }, [remainingPhotoSlots]);

  const onDropRejected = useCallback(() => {
    setErrorInfo({
      show: true,
      message: "Use imagens JPEG, PNG ou WebP de até 20 MB.",
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: DOG_IMAGE_ACCEPT,
    maxSize: MAX_SOURCE_DOG_IMAGE_BYTES,
    multiple: true,
    disabled: photoLimitReached,
  });

  const removePhoto = (photoToRemove: DogPhoto) => {
    if (photoToRemove.kind === "existing") {
      setPhotoPendingRemoval(photoToRemove);
      return;
    }

    if (photoToRemove.kind === "local") {
      URL.revokeObjectURL(photoToRemove.previewUrl);
      localPreviewUrls.current.delete(photoToRemove.previewUrl);
    }
    setPhotos(prev => prev.filter(photo => photo.id !== photoToRemove.id));
  };

  const confirmPhotoRemoval = () => {
    if (!photoPendingRemoval) return;

    setPhotos(prev => prev.filter(photo => photo.id !== photoPendingRemoval.id));
    setPhotoPendingRemoval(null);
  };

  const setCoverPhoto = (photoId: string) => {
    setPhotos(prev => {
      const selectedIndex = prev.findIndex(photo => photo.id === photoId);
      if (selectedIndex <= 0) return prev;
      const selectedPhoto = prev[selectedIndex];
      return [selectedPhoto, ...prev.filter((_, index) => index !== selectedIndex)];
    });
  };

  const toggleTag = (tag: DogTag) => {
    setFormData(prev => {
      const tags = prev.tags;
      if (tags.includes(tag)) {
        return { ...prev, tags: tags.filter(t => t !== tag) };
      }

      if (tags.length >= MAX_DOG_TAGS) {
        return prev;
      }

      return { ...prev, tags: [...tags, tag] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = submitter?.value === "published" ? "published" : "draft";
    if (status === "draft" && initialData?.publicationStatus === "published") {
      setConfirmUnpublish(true);
      return;
    }
    await save(status);
  };

  const save = async (publicationStatus: PublicationStatus) => {
    if (isSubmitting) return;
    const currentReferenceDate = useToday ? dogAgeReferenceDate(new Date()) : selectedReferenceDate;
    const ageEstimatedOn = hasAgeEstimate ? currentReferenceDate : undefined;
    if (ageEstimatedOn === "") {
      setErrorInfo({ show: true, message: "Informe a data da estimativa de idade." });
      return;
    }
    const inputSchema = legacyAge && formData.idade === legacyAge
      && (publicationStatus === "draft" || initialData?.publicationStatus === "published")
      ? dogInputWithPreservedAgeSchema
      : dogInputSchema;
    const validatedDetails = inputSchema.safeParse({ ...formData, ageEstimatedOn, publicationStatus, fotos: [] });
    if (!validatedDetails.success) {
      setErrorInfo({
        show: true,
        message: [...new Set(validatedDetails.error.issues.map(issue => issue.message))].join(" ")
          ?? "Revise os dados do cachorro antes de continuar.",
      });
      return;
    }

    setIsSubmitting(true);
    setUploadProgress("Processando...");
    const uploadedPhotoUrls: string[] = [];

    try {
      const localPhotoCount = photos.filter(photo => photo.kind === "local").length;
      const finalPhotos: string[] = [];
      let uploadedPhotoCount = 0;

      if (localPhotoCount > 0) {
        setUploadProgress("Enviando novas fotos...");
      }

      for (const photo of photos) {
        if (photo.kind === "existing") {
          finalPhotos.push(photo.url);
        } else {
          uploadedPhotoCount += 1;
          setUploadProgress(`Enviando foto ${uploadedPhotoCount} de ${localPhotoCount}...`);
          const uploadedUrl = await uploadImageToCloudinary(photo.file);
          uploadedPhotoUrls.push(uploadedUrl);
          finalPhotos.push(uploadedUrl);
        }
      }

      const finalData = inputSchema.parse({
        ...validatedDetails.data,
        fotos: finalPhotos,
      });

      setUploadProgress("Salvando dados...");
      await onSubmit(finalData);

      setSavedStatus(publicationStatus);
      setConfirmUnpublish(false);
      setShowSuccess(true);

    } catch (error: unknown) {
      await Promise.allSettled(
        uploadedPhotoUrls.map((url) => deleteUploadedCloudinaryImage(url)),
      );
      console.error(error);
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : "Erro ao salvar os dados do cachorro. Verifique sua conexão.";
      setErrorInfo({ show: true, message });
    } finally {
      setIsSubmitting(false);
      setUploadProgress("");
    }
  };

  const handleCloseSuccess = () => {
    setShowSuccess(false);
    navigate("/admin/dog");
  };

  return (
    <>

      <SuccessModal
        isOpen={showSuccess}
        onClose={handleCloseSuccess}
        title="Tudo certo!"
        message={savedStatus === "published" ? "Ficha publicada. As alterações estão salvas." : "Rascunho salvo. A ficha não está disponível ao público."}
      />

      <ErrorModal
        onReload={() => window.location.reload()}
        isOpen={errorInfo.show}
        onClose={() => setErrorInfo({ show: false, message: "" })}
        message={errorInfo.message}
      />

      <ConfirmModal
        isOpen={photoPendingRemoval !== null}
        onClose={() => setPhotoPendingRemoval(null)}
        onConfirm={confirmPhotoRemoval}
        title="Remover foto?"
        message="A foto será removida do cadastro quando você salvar as alterações."
        confirmText="Remover foto"
        isDestructive
      />

      <ConfirmModal isOpen={confirmUnpublish} onClose={() => setConfirmUnpublish(false)}
        onConfirm={() => void save("draft")} title="Voltar para rascunho?"
        message="A ficha será retirada do site. As informações e fotos serão preservadas."
        confirmText="Salvar e retirar do site" isConfirming={isSubmitting} />

      <FormShell
        title={title}
        backTo="/admin/dog"
        isDirty={isDirty && !showSuccess}
        isSubmitting={isSubmitting}
        submitLabel={buttonLabel}
        submittingLabel={uploadProgress || "Salvando..."}
        onSubmit={handleSubmit}
        noValidate
        actions={<PublicationActions status={initialData?.publicationStatus ?? "draft"}
          isSubmitting={isSubmitting} progress={uploadProgress} />}
      >
        <PublicationSection status={initialData?.publicationStatus ?? "draft"} updatedAt={initialData?.updatedAt} />
        <FormSection
          icon={<PawPrint size={24} />}
          title="Dados principais"
          description="Identificação e perfil básico do animal."
        >
          <Field controlId="dog-name" label="Nome" required>
            <Input
              maxLength={120}
              value={formData.nome}
              onChange={e => setFormData({...formData, nome: e.target.value})}
            />
          </Field>
          <div className={styles.ageEstimate} role="group" aria-labelledby="dog-age-estimate-title">
            <h3 id="dog-age-estimate-title" className={styles.ageEstimateTitle}>Idade do cão</h3>
            <div className={styles.ageFields}>
              <Field
                controlId="dog-age"
                label="Quantos anos ou meses ele tem?"
                required
                description={(
                  <>
                    <span>Se não souber ao certo, pode indicar uma faixa. Digite 2-3 e escolha anos, por exemplo.</span>
                    {legacyAge && (
                      <span className={styles.legacyValue} role="status">
                        Valor anterior: “{legacyAge}”. Informe uma nova estimativa para ativar a atualização automática.
                      </span>
                    )}
                  </>
                )}
              >
                <div className={styles.ageControl}>
                  <Input
                    pattern="[0-9]+(?:-[0-9]+)?"
                    maxLength={7}
                    className={styles.ageValueInput}
                    placeholder="Ex: 2 ou 2-3"
                    value={ageRange}
                    onBlur={normalizeAgeRange}
                    onChange={event => handleAgeRangeChange(event.target.value)}
                  />
                  <SelectComponent.Select
                    value={ageUnit}
                    onValueChange={handleAgeUnitChange}
                  >
                    <SelectComponent.SelectTrigger
                      aria-label="Unidade da idade"
                      className={styles.ageUnitTrigger}
                    >
                      <SelectComponent.SelectValue>
                        {ageUnit === "anos"
                          ? ageRange === "1" ? "ano" : "anos"
                          : ageRange === "1" ? "mês" : "meses"}
                      </SelectComponent.SelectValue>
                    </SelectComponent.SelectTrigger>
                    <SelectComponent.SelectContent className={styles.ageUnitContent}>
                      <SelectComponent.SelectItem value="anos">
                        {ageRange === "1" ? "ano" : "anos"}
                      </SelectComponent.SelectItem>
                      <SelectComponent.SelectItem value="meses">
                        {ageRange === "1" ? "mês" : "meses"}
                      </SelectComponent.SelectItem>
                    </SelectComponent.SelectContent>
                  </SelectComponent.Select>
                </div>
              </Field>
              <Field
                controlId="dog-age-date"
                label="Em que dia ele tinha essa idade?"
                description="O site usa essa data para atualizar a idade com o passar do tempo."
                required={hasAgeEstimate}
              >
                <div className={styles.ageDateControl}>
                  <Input
                    type="date"
                    className={styles.ageDateInput}
                    value={referenceDate}
                    onChange={event => {
                      setSelectedReferenceDate(event.target.value);
                      setUseToday(false);
                    }}
                  />
                  <Checkbox
                    checked={useToday}
                    aria-controls="dog-age-date"
                    onChange={event => setUseToday(event.target.checked)}
                  >
                    Usar hoje
                  </Checkbox>
                </div>
              </Field>
            </div>
          </div>
          <div className={styles.row}>
            <Field controlId="dog-age-category" label="Categoria">
              <SelectComponent.Select
                value={formData.cateIdade}
                onValueChange={value => {
                  const category = dogAgeCategorySchema.safeParse(value);
                  if (category.success) {
                    setFormData({ ...formData, cateIdade: category.data });
                  }
                }}
              >
                <SelectComponent.SelectTrigger id="dog-age-category">
                  <SelectComponent.SelectValue placeholder="Selecione a categoria" />
                </SelectComponent.SelectTrigger>
                <SelectComponent.SelectContent>
                  <SelectComponent.SelectItem value="filhote">Filhote</SelectComponent.SelectItem>
                  <SelectComponent.SelectItem value="adulto">Adulto</SelectComponent.SelectItem>
                  <SelectComponent.SelectItem value="idoso">Idoso</SelectComponent.SelectItem>
                </SelectComponent.SelectContent>
              </SelectComponent.Select>
            </Field>
            <Field controlId="dog-sex" label="Sexo">
              <SelectComponent.Select
                value={formData.sexo}
                onValueChange={value => {
                  const sex = dogSexSchema.safeParse(value);
                  if (sex.success) {
                    setFormData({ ...formData, sexo: sex.data });
                  }
                }}
              >
                <SelectComponent.SelectTrigger id="dog-sex">
                  <SelectComponent.SelectValue placeholder="Selecione o sexo" />
                </SelectComponent.SelectTrigger>
                <SelectComponent.SelectContent>
                  <SelectComponent.SelectItem value="Macho">Macho</SelectComponent.SelectItem>
                  <SelectComponent.SelectItem value="Fêmea">Fêmea</SelectComponent.SelectItem>
                </SelectComponent.SelectContent>
              </SelectComponent.Select>
            </Field>
          </div>
        </FormSection>

        <FormSection
          icon={<Images size={24} />}
          title={`Fotos (${photos.length}/${MAX_DOG_PHOTOS})`}
          description="Organize a capa e as imagens exibidas no perfil do animal."
        >
          {photos.length > 0 && (
            <div>
              <label style={{display:'block', marginBottom:'0.5rem', fontWeight:600, color:'var(--text-secondary)'}}>
                Clique em uma foto para defini-la como capa
              </label>
              <div className={styles.previewGrid}>
                {photos.map((photo, index) => {
                  const imageUrl = photo.kind === "existing"
                    ? resolveMockMediaUrl(photo.url)
                    : photo.previewUrl;
                  return (
                  <div key={photo.id} className={styles.previewCard}>
                    <button
                      type="button"
                      className={styles.photoButton}
                      aria-label={index === 0 ? "Foto de capa atual" : `Definir foto ${index + 1} como capa`}
                      disabled={index === 0}
                      onClick={() => setCoverPhoto(photo.id)}
                    >
                      <img src={imageUrl} alt={`Foto ${index + 1} de ${formData.nome || "cachorro"}`} />
                    </button>
                    <Button type="button" variant="outline" size="icon-sm" aria-label={`Remover foto ${index + 1}`} className={styles.removePhotoBtn} onClick={() => removePhoto(photo)}>
                      <X size={14} />
                    </Button>
                    {photo.kind === "local" && <span className={styles.newBadge}>Nova</span>}
                    {index === 0 && <span className={styles.mainBadge}>Capa Atual</span>}
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            {...getRootProps()}
            aria-disabled={photoLimitReached}
            className={`${styles.dropzone} ${isDragActive ? styles.dragActive : ''} ${photoLimitReached ? styles.dropzoneDisabled : ''}`}
          >
            <input {...getInputProps()} />
            <div className={styles.dropContent}>
              <UploadCloud size={40} color={isDragActive ? "var(--primary)" : "var(--text-muted)"} />
              {photoLimitReached ? (
                <>
                  <p>Limite de {MAX_DOG_PHOTOS} fotos atingido</p>
                  <span>Remova uma foto para adicionar outra</span>
                </>
              ) : (
                <>
                  {isDragActive ? <p>Solte aqui...</p> : <p>Arraste novas fotos aqui</p>}
                  <span>
                    Clique para selecionar — até 20 MB — restam {remainingPhotoSlots}
                  </span>
                </>
              )}
            </div>
              </div>
        </FormSection>

        <FormSection
          icon={<Tags size={24} />}
          title="Detalhes"
          description="Características usadas na busca e na apresentação pública."
        >
          <div className={styles.row}>
            <Field controlId="dog-appearance" label="Como você descreveria a aparência?">
              <Input
                value={formData.appearanceLabel ?? ""}
                maxLength={80}
                placeholder="Ex.: Pretinho (Nada Básico)"
                onChange={event => setFormData({ ...formData, appearanceLabel: event.target.value })}
              />
            </Field>
            <Field
              controlId="dog-temperament"
              label="Temperamento"
              required
              description={(
                <>
                  <span>Use um resumo curto exibido no card público.</span>
                  <span className={styles.selectionCount}>
                    {formData.temperamento.length}/{MAX_DOG_TEMPERAMENT_LENGTH}
                  </span>
                </>
              )}
            >
              <Input
                maxLength={MAX_DOG_TEMPERAMENT_LENGTH}
                placeholder="Ex: Dócil, tranquilo e sociável"
                value={formData.temperamento}
                onChange={e => setFormData({...formData, temperamento: e.target.value})}
              />
            </Field>
          </div>

          <div className={styles.inputGroup}>
            <label>Tags</label>
            <p id="tags-description" className={styles.fieldDescription}>
              Características curtas e úteis para busca e apresentação. Selecione até {MAX_DOG_TAGS}.
              <span className={styles.selectionCount}>{selectedTags.length}/{MAX_DOG_TAGS} selecionadas</span>
            </p>
            <div className={styles.tagsContainer}>
              {DOG_TAGS.map(tag => {
                const isSelected = selectedTags.includes(tag.value);

                return (
                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? "primary" : "outline"}
                    key={tag.value}
                    className={`${styles.tagButton} ${isSelected ? styles.active : ''}`}
                    aria-describedby="tags-description"
                    aria-pressed={isSelected}
                    disabled={!isSelected && tagLimitReached}
                    onClick={() => toggleTag(tag.value)}
                  >
                    {tag.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <Field controlId="dog-instagram" label="Link do Instagram">
            <Input
              type="url"
              maxLength={2_048}
              placeholder="https://instagram.com/..."
              value={formData.instaLink}
              onChange={e => setFormData({...formData, instaLink: e.target.value})}
            />
          </Field>

          <Field
            controlId="dog-description"
            label="Descrição"
            description="Descreva a personalidade do cão, seu comportamento e outras particularidades."
          >
            <Textarea
              rows={5}
              maxLength={5_000}
              value={formData.descricaoCompleta}
              onChange={e => setFormData({...formData, descricaoCompleta: e.target.value})}
            />
          </Field>

          <Field controlId="dog-status" label="Condição de saúde">
            <SelectComponent.Select
              value={formData.status}
              onValueChange={value => {
                const status = dogHealthStatusSchema.safeParse(value);
                if (status.success) {
                  setFormData({ ...formData, status: status.data });
                }
              }}
            >
              <SelectComponent.SelectTrigger id="dog-status">
                <SelectComponent.SelectValue placeholder="Selecione o status" />
              </SelectComponent.SelectTrigger>
              <SelectComponent.SelectContent>
                {DOG_HEALTH_STATUSES.map(status => (
                  <SelectComponent.SelectItem key={status} value={status}>
                    {status}
                  </SelectComponent.SelectItem>
                ))}
              </SelectComponent.SelectContent>
            </SelectComponent.Select>
          </Field>
        </FormSection>
      </FormShell>
    </>
  );
}
