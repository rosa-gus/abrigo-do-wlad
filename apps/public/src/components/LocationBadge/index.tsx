import { MapPin } from "lucide-react";
import { Badge } from "@jaci/ui/Badge";
import { Separator } from "@jaci/ui/Separator";

import styles from "./LocationBadge.module.css";

export function LocationBadge({ onImage = false }: { onImage?: boolean }) {
  return (
    <Badge
      variant={onImage ? "outline" : "success"}
      size={onImage ? "lg" : "md"}
      blur={onImage}
      className={onImage ? styles.onImage : undefined}
      leftIcon={<MapPin strokeWidth={1.5} aria-hidden="true" />}
    >
      <span className={styles.location}>
        Morumbi <Separator orientation="vertical" /> São Paulo
      </span>
    </Badge>
  );
}
