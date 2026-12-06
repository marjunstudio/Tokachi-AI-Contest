import { useState } from "react";
import { AosagiText } from "./AosagiText";
import { OnsenLoader } from "./OnsenLoader";
import styles from "./AiConsultPanel.module.css";

// Bさん担当: AI相談（本音入力・音声入力・例文チップ）パネル
interface AiConsultPanelProps {
  query: string;
  isSuggesting: boolean;
  onChangeQuery: (value: string) => void;
  onSubmit: (text: string) => void;
}

const PRESETS = [
  {
    label: "雪かきのあとに温まりたい",
    query: "朝から雪かきして体が冷えた。550円以内で熱めの湯に浸かって、帰りにインデアンに寄りたい"
  },
  {
    label: "サウナと水風呂でひと息",
    query: "白樺サウナと冷たい水風呂でのんびりしたい"
  },
  {
    label: "とろみのあるモール温泉",
    query: "とろみが強く、源泉かけ流しのモール温泉に入りたい"
  },
  {
    label: "レトロな銭湯と湯上がりごはん",
    query: "昭和レトロな温泉でゆっくりして、帰り道にラーメンを食べたい"
  }
];

export function AiConsultPanel({
  query,
  isSuggesting,
  onChangeQuery,
  onSubmit
}: AiConsultPanelProps) {
  const [isListening, setIsListening] = useState(false);

  function handleVoice() {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      const sample = PRESETS[0].query;
      onChangeQuery(sample);
      onSubmit(sample);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    setIsListening(true);

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onChangeQuery(transcript);
      setIsListening(false);
      onSubmit(transcript);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    rec.start();
  }

  return (
    <div className={styles.wrap}>
      <label className={styles.promptLabel} htmlFor="onsen-consult-prompt">
        <AosagiText>どんな温泉に入りたいですか？</AosagiText>
      </label>
      <textarea
        id="onsen-consult-prompt"
        className={styles.textarea}
        value={query}
        onChange={(e) => onChangeQuery(e.target.value)}
        onKeyDown={(e) => {
          if (!isSuggesting && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            onSubmit(query);
          }
        }}
        placeholder="例：帯広で、夜遅くまで入れる温泉を探したい"
      />

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.voiceBtn} ${isListening ? styles.listening : ""}`}
          disabled={isListening || isSuggesting}
          aria-busy={isListening || undefined}
          onClick={handleVoice}
        >
          <AosagiText>{isListening ? "聞き取り中…" : "音声で入力"}</AosagiText>
        </button>

        <button
          type="button"
          className={styles.submitBtn}
          disabled={isSuggesting}
          aria-busy={isSuggesting || undefined}
          onClick={() => onSubmit(query)}
        >
          {isSuggesting && <OnsenLoader size="sm" />}
          <AosagiText>{isSuggesting ? "提案を作成中…" : "おすすめを表示"}</AosagiText>
        </button>
      </div>

      <div className={styles.presets}>
        <p className={styles.presetsLabel}><AosagiText>例文から試す</AosagiText></p>
        <div className={styles.presetList}>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={styles.presetBtn}
              disabled={isSuggesting}
              onClick={() => {
                onChangeQuery(preset.query);
                onSubmit(preset.query);
              }}
            >
              <AosagiText>{preset.label}</AosagiText>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: Array<Array<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
}
