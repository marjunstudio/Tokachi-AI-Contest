import { createContext, useContext, type CSSProperties } from "react";
import labels from "../assets/aosagi/labels.json";
import styles from "./AosagiHeading.module.css";

export const AosagiEnabled = createContext(false);

const artwork = import.meta.glob<string>("../assets/aosagi/labels/*.png", {
  query: "?url",
  import: "default",
  eager: true
});
const labelIds: Record<string, string | undefined> = labels;

export function AosagiText({ children }: { children: string }) {
  const enabled = useContext(AosagiEnabled);
  const id = enabled ? labelIds[children] : undefined;
  const src = id && artwork[`../assets/aosagi/labels/${id}.png`];

  if (!src) return children;

  return (
    <span className={styles.label} style={{ "--label-image": `url("${src}")` } as CSSProperties}>
      <img className={styles.labelImage} src={src} alt={children} loading="lazy" />
    </span>
  );
}
