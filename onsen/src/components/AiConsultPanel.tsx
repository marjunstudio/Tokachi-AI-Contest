import { useState } from "react";
import styles from "./AiConsultPanel.module.css";

// Bさん担当: AI相談（本音入力・音声入力・例文チップ）パネル
interface AiConsultPanelProps {
  query: string;
  isSuggesting: boolean;
  onChangeQuery: (value: string) => void;
  onSubmit: (text: string) => void;
}

const PRESETS = [
  "朝から雪かきして腰がバキバキ。500円で熱めの湯に浸かって帰りにインデアン寄りたい",
  "仕事で頭がパンパン。白樺サウナとキンキンの水風呂でリセットしたい",
  "とにかく一番トロトロで鮮度のいい渋いモール温泉に入りたい",
  "昨日飲みすぎた…昭和レトロな温泉で生き返って食堂でラーメン食べたい"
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
      const sample = PRESETS[0];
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
      <textarea
        className={styles.textarea}
        value={query}
        onChange={(e) => onChangeQuery(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            onSubmit(query);
          }
        }}
        placeholder="今の疲れや気分、帰り道の予定をそのまま入力してください"
        aria-label="今の気分や条件を入力"
      />

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.voiceBtn} ${isListening ? styles.listening : ""}`}
          onClick={handleVoice}
        >
          {isListening ? "聞き取り中…" : "音声で入力"}
        </button>

        <button
          type="button"
          className={styles.submitBtn}
          disabled={isSuggesting}
          onClick={() => onSubmit(query)}
        >
          {isSuggesting ? "提案を作成中…" : "AIに1湯を選んでもらう"}
        </button>
      </div>

      <div className={styles.presets}>
        <p className={styles.presetsLabel}>例文から試す</p>
        <div className={styles.presetList}>
          {PRESETS.map((text) => (
            <button
              key={text}
              type="button"
              className={styles.presetBtn}
              onClick={() => {
                onChangeQuery(text);
                onSubmit(text);
              }}
            >
              {text}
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
