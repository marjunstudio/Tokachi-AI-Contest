import { AosagiText } from "./AosagiText";
import styles from "./OnsenLoader.module.css";

interface OnsenLoaderProps {
  size?: "sm" | "lg";
  label?: string;
  className?: string;
}

export function OnsenLoader({ size = "lg", label, className }: OnsenLoaderProps) {
  const isSmall = size === "sm";
  const strokeWidth = isSmall ? 4.2 : 2.8;

  const icon = (
    <svg
      className={isSmall ? styles.iconSm : styles.iconLg}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      {!isSmall && (
        <>
          <ellipse className={styles.waterFill} cx="32" cy="46.5" rx="20" ry="8" />
          <ellipse
            className={styles.ripple}
            cx="32"
            cy="46.5"
            rx="10"
            ry="3.8"
            strokeWidth="1.6"
          />
        </>
      )}
      <path
        className={styles.tub}
        d="M19.5 39.4C13.8 40.9 11 43.4 11 46.3C11 51.1 20.4 55 32 55C43.6 55 53 51.1 53 46.3C53 43.4 50.2 40.9 44.5 39.4"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className={`${styles.steam} ${styles.steamLeft}`}
        d="M22 38C19 32.5 25 27.5 22 22"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        className={`${styles.steam} ${styles.steamCenter}`}
        d="M32 37C28.5 30.5 35.5 24.5 32 17"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        className={`${styles.steam} ${styles.steamRight}`}
        d="M42 38C39 32.5 45 27.5 42 22"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );

  if (isSmall) {
    return (
      <span
        className={className ? `${styles.inlineWrap} ${className}` : styles.inlineWrap}
        aria-hidden="true"
      >
        {icon}
      </span>
    );
  }

  return (
    <div
      className={className ? `${styles.blockWrap} ${className}` : styles.blockWrap}
      role="status"
      aria-live="polite"
    >
      {icon}
      {label && (
        <p className={styles.label}>
          <AosagiText>{label}</AosagiText>
        </p>
      )}
    </div>
  );
}
