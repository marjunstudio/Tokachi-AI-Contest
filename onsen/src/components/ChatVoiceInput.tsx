import { useEffect, useRef, useState } from "react";
import styles from "./PersonaChat.module.css";

interface SpeechRecognitionLike {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function ChatVoiceInput({
  disabled, onResult
}: { disabled: boolean; onResult: (transcript: string) => void }) {
  const browser = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const recognition = useRef<SpeechRecognitionLike>();
  const [listening, setListening] = useState(false);

  useEffect(() => () => {
    const active = recognition.current;
    if (!active) return;
    active.onresult = null;
    active.onerror = null;
    active.onend = null;
    active.abort();
  }, []);

  if (!SpeechRecognition) return null;

  function startListening() {
    if (!SpeechRecognition || recognition.current) return;
    const current = new SpeechRecognition();
    function finish() {
      if (recognition.current !== current) return;
      recognition.current = undefined;
      setListening(false);
    }
    current.lang = "ja-JP";
    current.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript;
      if (text) onResult(text);
    };
    current.onerror = finish;
    current.onend = finish;
    recognition.current = current;
    setListening(true);
    try {
      current.start();
    } catch {
      finish();
    }
  }

  return (
    <button
      type="button"
      className={styles.voiceButton}
      aria-label={listening ? "聞き取り中" : "音声で入力"}
      title={listening ? "聞き取り中" : "音声で入力"}
      disabled={listening || disabled}
      onClick={startListening}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="12" rx="3" />
        <path d="M6 10v2a6 6 0 0 0 12 0v-2M12 18v3m-3 0h6" />
      </svg>
    </button>
  );
}
