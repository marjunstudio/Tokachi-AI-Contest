import { useRef } from "react";
import brand from "../assets/aosagi/brand.png";
import { AosagiHeading } from "./AosagiHeading";
import { AosagiText } from "./AosagiText";
import styles from "./Header.module.css";

export const FONT_CHOICES = [
  { id: "klee-one", label: "Klee One" },
  { id: "default", label: "標準" },
  { id: "gothic", label: "ゴシック体" },
  { id: "mincho", label: "明朝体" },
  { id: "rounded", label: "丸ゴシック体" },
  { id: "ryokan", label: "温泉旅館" },
  { id: "aosagi", label: "あおさぎ" }
] as const;

export type FontChoice = (typeof FONT_CHOICES)[number]["id"];

interface HeaderProps {
  compact?: boolean;
  font: FontChoice;
  onChangeFont: (font: FontChoice) => void;
}

export function Header({ compact = false, font, onChangeFont }: HeaderProps) {
  const fontPicker = useRef<HTMLDetailsElement>(null);

  function closeFontPicker() {
    if (!fontPicker.current) return;
    fontPicker.current.open = false;
    fontPicker.current.querySelector("summary")?.focus();
  }

  return (
    <header className={styles.header} data-compact={compact}>
      <div className={styles.inner}>
        <a className={styles.title} href="#top">
          <img
            className={styles.brandMark}
            src={`${import.meta.env.BASE_URL}onsen-mark.png`}
            width="28"
            height="28"
            alt=""
          />
          <img
            className={styles.wordmark}
            src={brand}
            width="582"
            height="87"
            alt="とかち湯めぐり"
          />
        </a>

        <details
          className={styles.fontPicker}
          ref={fontPicker}
          onKeyDown={(event) => {
            if (event.key === "Escape" && event.currentTarget.open) closeFontPicker();
          }}
        >
          <summary className={styles.fontSummary} aria-label="書体を変更"><AosagiText>書体</AosagiText></summary>
          <div className={styles.fontMenu} role="group" aria-label="アプリの書体">
            {FONT_CHOICES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={font === id}
                data-font={id}
                onClick={() => {
                  onChangeFont(id);
                  closeFontPicker();
                }}
              >
                {id === "aosagi" ? <AosagiHeading name="menu" /> : label}
              </button>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
