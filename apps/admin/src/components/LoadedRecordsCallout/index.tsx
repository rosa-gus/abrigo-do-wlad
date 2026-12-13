import { RefreshCcw } from "lucide-react";
import { Button } from "@jaci/ui/Button";
import {
  Card,
  CardBody,
  CardContent,
  CardIcon,
  CardTitle,
} from "@jaci/ui/Card";
import styles from "./LoadedRecordsCallout.module.css";

interface LoadedRecordsCalloutProps {
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}

export function LoadedRecordsCallout({
  hasMore,
  loading,
  loadingMore,
  onLoadMore,
}: LoadedRecordsCalloutProps) {
  if (!import.meta.env.DEV && (loading || !hasMore)) return null;

  return (
    <Card variant="callout" tone="info" size="sm" layout="inline" className={styles.callout}>
      <CardBody>
        <CardIcon>
          <RefreshCcw size={20} aria-hidden="true" />
        </CardIcon>
        <CardTitle>Busca e filtros</CardTitle>
        <CardContent className={styles.content}>
          <p>Os resultados incluem apenas os registros carregados até agora.</p>
          <Button
            type="button"
            variant="text"
            size="sm"
            align="start"
            disabled={loadingMore || !hasMore}
            onClick={onLoadMore}
          >
            {loadingMore ? "Carregando..." : "Carregar mais registros"}
          </Button>
        </CardContent>
      </CardBody>
    </Card>
  );
}
