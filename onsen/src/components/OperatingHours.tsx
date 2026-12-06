import { splitOperatingHours } from "../lib/operatingHours";
import { AosagiText } from "./AosagiText";
import styles from "./OperatingHours.module.css";

export function OperatingHours({ hours }: { hours: string }) {
  return (
    <span className={styles.hours}>
      {splitOperatingHours(hours).map((line, lineIndex) => (
        <span className={styles.line} key={lineIndex}>
          {line.map((part, partIndex) => (
            <span className={styles.part} key={partIndex}><AosagiText>{part}</AosagiText></span>
          ))}
        </span>
      ))}
    </span>
  );
}
