import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  DEFAULT_PERSONA,
  PERSONAS,
  personaImageUrl,
  type PersonaExpression,
  type PersonaId,
  type PersonaInfo
} from "../../server/personaCatalog";
import { SUGGEST_LIMITS } from "../../server/suggestApiTypes";
import type { AiDialogueResult } from "../lib/suggestOnsen";
import type { AiSuggestionResult, Onsen } from "../types/onsen";
import { AdmissionPrice } from "./AdmissionPrice";
import { ChatVoiceInput } from "./ChatVoiceInput";
import { OnsenLoader } from "./OnsenLoader";
import styles from "./PersonaChat.module.css";

export type ChatParticipants = PersonaId | [PersonaId, PersonaId];

interface PersonaChatProps {
  onsenList: Onsen[];
  onAsk: (query: string, participants: ChatParticipants) => Promise<AiDialogueResult | null>;
  onShowOnsen: (result: AiSuggestionResult) => void;
  isSuggesting: boolean;
  visible: boolean;
  mobile: boolean;
}

type ChatMessage =
  | { kind: "prompt"; text: string }
  | { kind: "notice"; persona: PersonaInfo; expression: PersonaExpression; text: string }
  | { kind: "recommendation"; persona: PersonaInfo; onsen: Onsen; result: AiDialogueResult };

type ChatHistories = Record<"solo" | "dialogue", ChatMessage[]>;
const CHAT_HISTORY_KEY = "onsen-persona-chat-history-v1";
const DIALOGUE_LINE_DELAY_MS = 1_500;

function readChatHistories(): ChatHistories {
  try {
    const saved: Partial<ChatHistories> | null = JSON.parse(sessionStorage.getItem(CHAT_HISTORY_KEY) ?? "null");
    return {
      solo: Array.isArray(saved?.solo) ? saved.solo : [],
      dialogue: Array.isArray(saved?.dialogue) ? saved.dialogue : []
    };
  } catch {
    return { solo: [], dialogue: [] };
  }
}

const PERSONA_CHAT_COPY = {
  sommelier: {
    welcome: "今日はどんな湯をお探しですか？",
    intro: "気分やご予算に合わせて、十勝の湯をご案内します。",
    suggestions: ["雪かきのあとに温まりたい", "とろみのあるモール温泉", "夜遅くまで入れる温泉"],
    placeholder: "気分や予算を入力",
    pending: "ご希望に合う湯を探しています"
  },
  joren: {
    welcome: "今日はどんな湯に行くべ？",
    intro: "地元の銭湯なら任せときな。いい湯もいろいろあるべ。",
    suggestions: ["地元で人気の銭湯に行きたい", "550円くらいで入れる温泉", "源泉かけ流しの銭湯"],
    placeholder: "場所や予算を教えてくれ",
    pending: "ちょっと待ってな。いい湯を探してるぞ"
  },
  saunner: {
    welcome: "今日はどんなサウナに行きたい？",
    intro: "サウナ、水風呂、外気浴。こだわりを聞かせて！",
    suggestions: ["ロウリュがあるサウナ", "冷たい水風呂がある温泉", "外気浴ができる温泉"],
    placeholder: "サウナのこだわりを入力",
    pending: "好みのサウナ、探してるよ！"
  },
  guide: {
    welcome: "十勝のどのあたりにお出かけですか？",
    intro: "初めての方でも立ち寄りやすい温泉をご案内しますね。",
    suggestions: ["帯広駅から行きやすい温泉", "景色のいい露天風呂", "親子で立ち寄りやすい温泉"],
    placeholder: "行き先や旅の予定を入力",
    pending: "旅の途中に寄れる温泉を探しています"
  },
  toji: {
    welcome: "どんな湯ざわりがお好みですか？",
    intro: "泉質や湯温を見ながら、お好みの湯を一緒に探しましょう。",
    suggestions: ["ぬるめのお湯でゆっくりしたい", "とろみのあるお湯に入りたい", "硫黄の香りがする温泉"],
    placeholder: "お好みの泉質や湯温を入力",
    pending: "湯温や泉質を見ながら選んでいます"
  }
} satisfies Record<PersonaId, {
  welcome: string;
  intro: string;
  suggestions: readonly string[];
  placeholder: string;
  pending: string;
}>;

function Avatar({
  persona, expression = "normal", className
}: { persona: PersonaId; expression?: PersonaExpression; className?: string }) {
  return <img className={className ?? styles.avatar} src={personaImageUrl(persona, expression)} alt="" />;
}

function ReplySkeleton({ first = false }: { first?: boolean }) {
  return (
    <div className={`${styles.reply} ${first ? styles.firstSkeleton : ""}`} aria-hidden="true">
      <span className={styles.skeletonAvatar} />
      <div className={`${styles.dialogueSpeech} ${styles.skeletonSpeech}`}>
        <span />
        <span />
      </div>
    </div>
  );
}

function RecommendationCard({
  message, onShowOnsen
}: {
  message: Extract<ChatMessage, { kind: "recommendation" }>;
  onShowOnsen: PersonaChatProps["onShowOnsen"];
}) {
  return (
    <button type="button" className={styles.facility} onClick={() => onShowOnsen(message.result)}>
      <span>
        <strong>{message.onsen.name}</strong>
        <small>{message.onsen.area}・<AdmissionPrice admission={message.onsen.admission} /></small>
        {message.result.source === "local" && (
          <small className={styles.localNotice}>簡易提案・営業時間を確認</small>
        )}
        <span className={styles.facilityAction}>地図と詳細を見る</span>
      </span>
      <span aria-hidden="true">↗</span>
    </button>
  );
}

export function PersonaChat({ onsenList, onAsk, onShowOnsen, isSuggesting, visible, mobile }: PersonaChatProps) {
  const [persona, setPersona] = useState(() => PERSONAS.find(({ id }) => id === DEFAULT_PERSONA) ?? PERSONAS[0]);
  const [dialogueMode, setDialogueMode] = useState(false);
  const [selectedPair, setSelectedPair] = useState<PersonaInfo[]>();
  const [draft, setDraft] = useState("");
  const [histories, setHistories] = useState(readChatHistories);
  const [isSending, setIsSending] = useState(false);
  const [dialogueReveal, setDialogueReveal] = useState<{ message: ChatMessage; shown: number; total: number }>();
  const requestPending = useRef(false);
  const titleId = useId();
  const transcript = useRef<HTMLDivElement>(null);
  const composerInput = useRef<HTMLTextAreaElement>(null);
  const latestDialogue = useRef<HTMLDivElement>(null);
  const mode = dialogueMode ? "dialogue" : "solo";
  const messages = histories[mode];
  const isRevealing = dialogueMode && dialogueReveal !== undefined && dialogueReveal.shown < dialogueReveal.total;
  const isBusy = isSending || isSuggesting || isRevealing;
  const copy = PERSONA_CHAT_COPY[persona.id];
  const defaultPartner = PERSONAS.find((character) => character.id !== persona.id);
  const pair = selectedPair ?? (defaultPartner ? [persona, defaultPartner] : [persona]);
  const speakers = dialogueMode ? pair : [persona];
  const canSend = !isBusy && (!dialogueMode || pair.length === 2);
  const suggestions = dialogueMode
    ? ["今から入れる温泉", "雪かきのあとに温まりたい", "露天風呂がある温泉"]
    : copy.suggestions;
  const visibleSuggestions = mobile ? suggestions.slice(0, 2) : suggestions;

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(histories));
    } catch {
      // The chat stays usable when browser storage is unavailable.
    }
  }, [histories]);

  useEffect(() => {
    if (!visible || !isRevealing || !dialogueReveal) return;
    const timer = window.setTimeout(() => {
      setDialogueReveal({ ...dialogueReveal, shown: dialogueReveal.shown + 1 });
    }, DIALOGUE_LINE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [dialogueReveal, isRevealing, visible]);

  useEffect(() => {
    const viewport = transcript.current;
    if (!visible || !viewport) return;

    const dialogue = dialogueMode && dialogueReveal?.message === messages[messages.length - 1]
      ? null : latestDialogue.current;
    viewport.scrollTop = dialogue
      ? viewport.scrollTop + dialogue.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 8
      : viewport.scrollHeight;
  }, [dialogueMode, dialogueReveal, messages, isSending, visible]);

  useEffect(() => {
    const input = composerInput.current;
    const isAppleTouchDevice = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!mobile || !visible || !input || !isAppleTouchDevice) return;

    let tapStart: Touch | undefined;
    let restoreFrame = 0;

    function keepViewportInPlace() {
      if (!input || input.hasAttribute("data-focus-without-pan")) return;
      // WebKit can reveal the field despite preventScroll. Clip it for the focus frame.
      input.setAttribute("data-focus-without-pan", "");
      restoreFrame = requestAnimationFrame(() => input.removeAttribute("data-focus-without-pan"));
    }

    function recordTap(event: TouchEvent) {
      tapStart = event.touches.length === 1 ? event.touches[0] : undefined;
    }

    function focusOnTap(event: TouchEvent) {
      const start = tapStart;
      tapStart = undefined;
      if (!input || input === document.activeElement || !start || event.touches.length !== 0 || !event.cancelable) return;

      const end = event.changedTouches[0];
      if (end?.identifier !== start.identifier || Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 8) return;

      event.preventDefault();
      keepViewportInPlace();
      input.focus({ preventScroll: true });
    }

    input.addEventListener("touchstart", recordTap, { passive: true });
    input.addEventListener("touchend", focusOnTap, { passive: false });
    input.addEventListener("focus", keepViewportInPlace);
    return () => {
      input.removeEventListener("touchstart", recordTap);
      input.removeEventListener("touchend", focusOnTap);
      input.removeEventListener("focus", keepViewportInPlace);
      cancelAnimationFrame(restoreFrame);
      input.removeAttribute("data-focus-without-pan");
    };
  }, [mobile, visible]);

  function selectPersona(character: PersonaInfo) {
    if (!dialogueMode) {
      setPersona(character);
      return;
    }

    setSelectedPair((current) => {
      const recent = (current ?? pair).filter(({ id }) => id !== character.id);
      return [...recent, character].slice(-2);
    });
  }

  async function sendPrompt(query: string) {
    const prompt = query.trim();
    const [first, second] = speakers;
    if (!prompt || !first || !canSend || requestPending.current) return;
    const participants: ChatParticipants = dialogueMode && second ? [first.id, second.id] : first.id;

    const previous = messages.filter((message) => message.kind === "prompt").slice(-1)[0]?.text;
    const contextBudget = SUGGEST_LIMITS.maxQueryChars - prompt.length - 24;
    const request = previous && contextBudget > 0
      ? `前の希望: ${previous.slice(0, Math.min(120, contextBudget))}\n今回の希望（優先）: ${prompt}`
      : prompt;

    requestPending.current = true;
    setIsSending(true);
    function appendMessage(message: ChatMessage) {
      setHistories((current) => ({ ...current, [mode]: [...current[mode], message] }));
    }
    appendMessage({ kind: "prompt", text: prompt });

    let reply: ChatMessage;
    try {
      const result = await onAsk(request, participants);
      const onsen = result && onsenList.find((facility) => facility.id === result.primaryId);
      reply = onsen && result
        ? { kind: "recommendation", persona: first, onsen, result }
        : {
            kind: "notice", persona: first, expression: "troubled",
            text: "条件に合う日帰り温泉が見つかりませんでした。希望するエリアや条件を変えてみてください。"
          };
    } catch {
      reply = {
        kind: "notice", persona: first, expression: "sorry",
        text: "おすすめを表示できませんでした。時間をおいてもう一度お試しください。"
      };
    }

    if (dialogueMode && reply.kind === "recommendation" && reply.result.dialogue?.length) {
      setDialogueReveal({ message: reply, shown: 0, total: reply.result.dialogue.length });
    }
    appendMessage(reply);
    requestPending.current = false;
    setIsSending(false);
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !canSend || requestPending.current) return;
    void sendPrompt(draft);
    setDraft("");
  }

  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h2 id={titleId}>Persona Onsen AI</h2>
          <div className={styles.chatModes} role="group" aria-label="相談方法">
            <button type="button" aria-pressed={!dialogueMode} disabled={isSending} onClick={() => setDialogueMode(false)}>
              1人に相談
            </button>
            <button type="button" aria-pressed={dialogueMode} disabled={isSending} onClick={() => setDialogueMode(true)}>
              2人で対談
            </button>
          </div>
        </div>
        <div className={styles.personaPicker}>
          <div className={styles.personaChoices} role="group" aria-label="話すペルソナを選ぶ">
            {PERSONAS.map((character) => {
              const order = speakers.findIndex(({ id }) => id === character.id) + 1;
              return (
                <button
                  key={character.id}
                  type="button"
                  title={character.label}
                  aria-label={character.label}
                  aria-pressed={order > 0}
                  disabled={isSending}
                  onClick={() => selectPersona(character)}
                >
                  <Avatar persona={character.id} expression={order > 0 && isSending ? "thinking" : "normal"} />
                  {dialogueMode && order > 0 && <span className={styles.personaRole} aria-hidden="true">{order}</span>}
                </button>
              );
            })}
          </div>
          <span className={styles.personaName} aria-live="polite">
            {dialogueMode
              ? pair.length === 2 ? pair.map(({ label }) => label).join(" × ") : "別々の2人を選んでください"
              : persona.label}
          </span>
        </div>
      </header>

      <div className={styles.scrollArea} ref={transcript} tabIndex={0} role="region" aria-label="AIチャットの会話">
        {messages.length === 0 && (
          <div className={styles.starter}>
            {dialogueMode ? (
              <>
                <div className={`${styles.dialogueWaiting} ${styles.dialogueIntro}`}>
                  {pair.map(({ id }) => <Avatar key={id} persona={id} className={styles.welcomePortrait} />)}
                </div>
                <p className={styles.welcome}>2人にどんな温泉を相談しますか？</p>
              </>
            ) : (
              <>
                <Avatar persona={persona.id} className={styles.welcomePortrait} />
                <p className={styles.welcome}>{copy.welcome}</p>
                <p className={styles.welcomeIntro}>{copy.intro}</p>
              </>
            )}
            <div className={styles.suggestions} role="group" aria-label="質問例">
              {visibleSuggestions.map((prompt) => (
                <button key={prompt} type="button" disabled={!canSend} onClick={() => void sendPrompt(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.transcript} role="log" aria-label="メッセージ" aria-relevant="additions">
          {messages.map((message, index) => {
            if (message.kind === "prompt") {
              return (
                <div key={index} className={styles.prompt}>
                  <span className={styles.srOnly}>あなたの質問。</span>
                  <p>{message.text}</p>
                </div>
              );
            }

            if (message.kind === "recommendation" && dialogueMode) {
              const shown = dialogueReveal?.message === message ? dialogueReveal.shown : undefined;
              const lines = message.result.dialogue;
              const hasNextLine = shown !== undefined && shown < (lines?.length ?? 0);
              return (
                <div
                  key={index}
                  className={styles.transcript}
                  ref={message.result.dialogue && index === messages.length - 1 ? latestDialogue : undefined}
                >
                  {lines?.slice(0, shown).map((line, lineIndex) => (
                    <div key={lineIndex} className={styles.reply}>
                      <Avatar persona={line.persona} expression={line.expression} />
                      <div className={`${styles.replyBody} ${styles.dialogueSpeech}`}>
                        <strong className={styles.speaker}>
                          {PERSONAS.find(({ id }) => id === line.persona)?.label}
                        </strong>
                        <p>{line.text}</p>
                      </div>
                    </div>
                  ))}
                  {hasNextLine ? (
                    <ReplySkeleton first={shown === 0} />
                  ) : (
                    <div className={styles.dialogueVerdict}>
                      <strong className={styles.speaker}>{lines?.length ? "2人の結論" : "おすすめの温泉"}</strong>
                      {message.result.source === "local" && <p>対談を取得できなかったため、簡易提案を表示しています。</p>}
                      <p>{message.result.reason}</p>
                      <RecommendationCard message={message} onShowOnsen={onShowOnsen} />
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div key={index} className={styles.reply}>
                <Avatar
                  persona={message.persona.id}
                  expression={message.kind === "notice" ? message.expression : message.result.expression ?? "smile"}
                />
                <div className={styles.replyBody}>
                  <strong className={styles.speaker}>{message.persona.label}</strong>
                  <p>{message.kind === "recommendation" ? message.result.reason : message.text}</p>
                  {message.kind === "recommendation" && <RecommendationCard message={message} onShowOnsen={onShowOnsen} />}
                </div>
              </div>
            );
          })}
        </div>
        {isSending && (
          dialogueMode ? (
            <div className={`${styles.reply} ${styles.dialogueReply}`} role="status">
              <div className={styles.dialogueWaiting}>
                {speakers.map(({ id }) => <Avatar key={id} persona={id} expression="thinking" />)}
              </div>
              <div className={styles.replyBody}>
                <strong className={styles.speaker}>対談中</strong>
                <p className={styles.pending}>
                  <OnsenLoader size="sm" />
                  <span>2人でおすすめの温泉を選んでいます</span>
                </p>
              </div>
            </div>
          ) : (
            <div role="status">
              <span className={styles.srOnly}>{copy.pending}</span>
              <ReplySkeleton first />
            </div>
          )
        )}
      </div>

      <form className={styles.composer} onSubmit={submitPrompt}>
        <textarea
          ref={composerInput}
          rows={1}
          maxLength={SUGGEST_LIMITS.maxQueryChars}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
          aria-label="ペルソナへのメッセージ"
          placeholder={dialogueMode ? "2人に聞きたいことを入力" : copy.placeholder}
        />
        {visible && (
          <ChatVoiceInput disabled={isBusy} onResult={(text) => setDraft(text.slice(0, SUGGEST_LIMITS.maxQueryChars))} />
        )}
        <button type="submit" aria-label="送信" disabled={!draft.trim() || !canSend}>
          <span aria-hidden="true">↑</span>
        </button>
      </form>
    </section>
  );
}
