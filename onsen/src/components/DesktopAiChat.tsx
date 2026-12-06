import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { AiSuggestionResult, Onsen } from "../types/onsen";
import { AdmissionPrice } from "./AdmissionPrice";
import { AosagiText } from "./AosagiText";
import styles from "./DesktopAiChat.module.css";

interface DesktopAiChatProps {
  onsenList: Onsen[];
  onAsk: (query: string) => Promise<AiSuggestionResult | null>;
  onShowOnsen: (result: AiSuggestionResult) => void;
  isSuggesting?: boolean;
}

type ChatMessage = { kind: "prompt" | "notice"; text: string } | {
  kind: "recommendation";
  onsen: Onsen;
  result: AiSuggestionResult;
};

const SUGGESTED_PROMPTS = [
  "雪かきのあとに温まりたい",
  "とろみのあるモール温泉",
  "夜遅くまで入れる温泉"
];

export function DesktopAiChat({
  onsenList,
  onAsk,
  onShowOnsen,
  isSuggesting = false
}: DesktopAiChatProps) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const titleId = useId();
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const requestPending = useRef(false);
  const isBusy = isSending || isSuggesting;

  useEffect(() => {
    if (transcript.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [messages, isSending]);

  async function sendPrompt(query: string) {
    const prompt = query.trim();
    if (!prompt || isSuggesting || requestPending.current) return;

    requestPending.current = true;
    setIsSending(true);
    setMessages((history) => [...history, { kind: "prompt", text: prompt }]);
    try {
      const result = await onAsk(prompt);
      const onsen = result && onsenList.find((facility) => facility.id === result.primaryId);
      const reply: ChatMessage = onsen && result
        ? { kind: "recommendation", onsen, result }
        : { kind: "notice", text: "日帰りで入れる温泉の候補が見つかりませんでした。希望する地域や条件を変えてお試しください。" };
      setMessages((history) => [...history, reply]);
    } catch {
      setMessages((history) => [
        ...history,
        { kind: "notice", text: "おすすめを表示できませんでした。時間をおいてもう一度お試しください。" }
      ]);
    } finally {
      requestPending.current = false;
      setIsSending(false);
    }
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || isBusy || requestPending.current) return;
    void sendPrompt(draft);
    setDraft("");
    input.current?.focus({ preventScroll: true });
  }

  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId}><AosagiText>温泉ソムリエ</AosagiText></h2>
      </header>

      <div className={styles.scrollArea} ref={transcript} tabIndex={0} role="region" aria-label="AIチャットの会話">
        {messages.length === 0 && (
          <div className={styles.starter}>
            <p>エリアや予算、その日の気分から温泉を探せます。</p>
            <div className={styles.suggestions} role="group" aria-label="質問例">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    input.current?.focus({ preventScroll: true });
                    void sendPrompt(prompt);
                  }}
                >
                  <AosagiText>{prompt}</AosagiText>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.transcript} role="log" aria-label="メッセージ" aria-relevant="additions">
          {messages.map((message, index) => (
            <div key={index} className={message.kind === "prompt" ? styles.prompt : styles.reply}>
              <span className={styles.srOnly}>{message.kind === "prompt" ? "あなたの質問。" : "AIの回答。"}</span>
              {message.kind === "recommendation" ? (
                <>
                  <p>{message.result.reason}</p>
                  <button type="button" className={styles.facility} onClick={() => onShowOnsen(message.result)}>
                    <span>
                      <strong><AosagiText>{message.onsen.name}</AosagiText></strong>
                      <small>{message.onsen.area}・<AdmissionPrice admission={message.onsen.admission} /></small>
                      <span className={styles.facilityAction}><AosagiText>地図と詳細を見る</AosagiText></span>
                    </span>
                    <span aria-hidden="true">↗</span>
                  </button>
                </>
              ) : (
                <p>{message.text}</p>
              )}
            </div>
          ))}
        </div>
        {isSending && (
          <p className={styles.pending} role="status">
            <AosagiText>温泉を探しています</AosagiText>
            <span className={styles.activityDots} aria-hidden="true">
              <span /><span /><span />
            </span>
          </p>
        )}
      </div>

      <form className={styles.composer} onSubmit={submitPrompt}>
        <input
          ref={input}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="温泉ソムリエへのメッセージ"
          placeholder="入りたい温泉を入力"
          autoComplete="off"
        />
        <button type="submit" disabled={!draft.trim() || isBusy}><AosagiText>送信</AosagiText></button>
      </form>
    </section>
  );
}
