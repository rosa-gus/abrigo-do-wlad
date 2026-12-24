import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@jaci/ui/Button";
import { DogForm } from "../../components/DogForm";
import { dogRouteId, getDogById, updateDog } from "../../services/dogs";
import type { DogInput, DogProps } from "../../types/dogs";

export default function EditDog() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dogData, setDogData] = useState<DogProps | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const dogId = id ?? "";

  useEffect(() => {
    let active = true;

    async function load() {
      if (!/^(?:doc:[A-Za-z0-9_-]{1,128}|\d{1,16})$/.test(dogId)) {
        setLoadError("O identificador do cachorro é inválido.");
        setLoading(false);
        return;
      }

      try {
        const data = await getDogById(dogId);
        if (!active) return;

        if (data) setDogData(data);
        else setLoadError("Cachorro não encontrado.");
      } catch {
        if (active) {
          setLoadError("Não foi possível carregar os dados do cachorro.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [dogId, id]);

  const handleUpdate = async ({ idade, ageEstimatedOn, ...details }: DogInput) => {
    if (!dogData) return;
    const changedAge = idade !== dogData.idade;
    await updateDog(dogRouteId(dogData), {
      ...details,
      idade: changedAge ? idade : undefined,
      ageEstimatedOn: changedAge || ageEstimatedOn !== dogData.ageEstimate?.estimatedOn ? ageEstimatedOn : undefined,
      expectedUpdateTime: dogData.revision,
    });
  };

  if (loading) {
    return <div className="container" style={{ padding: "2rem" }}>Carregando...</div>;
  }

  if (loadError || !dogData) {
    return (
      <div className="container" style={{ padding: "2rem" }} role="alert">
        <p>{loadError ?? "Cachorro não encontrado."}</p>
        <Button type="button" variant="secondary" onClick={() => navigate("/admin/dog")}>
          Voltar para cachorros
        </Button>
      </div>
    );
  }

  return (
    <DogForm
      title={`Editar: ${dogData.nome}`}
      buttonLabel="Salvar Alterações"
      initialData={dogData}
      onSubmit={handleUpdate}
    />
  );
}
