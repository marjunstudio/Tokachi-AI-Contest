import { useRef, type ReactNode, type Ref } from "react";
import { getOnsenContact } from "../data/onsenContacts";
import { ONSEN_DESCRIPTIONS } from "../data/onsenDescriptions";
import { ONSEN_PHOTOS } from "../data/onsenPhotos";
import { getAdmissionConfirmation } from "../lib/admission";
import { getSpringQuality } from "../lib/springQuality";
import type { AiSuggestionResult, Onsen } from "../types/onsen";
import { AdmissionPrice } from "./AdmissionPrice";
import { AosagiText } from "./AosagiText";
import { OperatingHours } from "./OperatingHours";
import styles from "./OnsenDetail.module.css";

interface OnsenDetailProps {
  onsen: Onsen;
  allOnsen: Onsen[];
  aiResult: AiSuggestionResult | null;
  onSelectOnsen: (id: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  mobile?: boolean;
  sheetExpanded?: boolean;
  onSheetExpandedChange?: (expanded: boolean) => void;
  sectionRef?: Ref<HTMLElement>;
  resizeHandle?: ReactNode;
}

export function OnsenDetail({
  onsen,
  allOnsen,
  aiResult,
  onSelectOnsen,
  isFavorite = false,
  onToggleFavorite,
  mobile = false,
  sheetExpanded = false,
  onSheetExpandedChange,
  sectionRef,
  resizeHandle
}: OnsenDetailProps) {
  const expandedBySummary = useRef<HTMLElement | null>(null);
  const suggestion = aiResult?.primaryId === onsen.id ? aiResult : null;
  const contact = getOnsenContact(onsen.id);
  const spring = getSpringQuality(onsen.id);
  const description = ONSEN_DESCRIPTIONS[onsen.id];
  const photos = ONSEN_PHOTOS[onsen.id];
  const sources = new Map<string, string[]>();
  const factsSources = [
    ["施設情報", onsen.sourceUrl],
    ["料金", onsen.admission.sourceUrl],
    ["営業時間", onsen.hoursSourceUrl],
    ["泉質", spring.sourceUrl]
  ] as const;
  for (const [label, url] of factsSources) {
    if (url) sources.set(url, [...(sources.get(url) ?? []), label]);
  }
  const admissionNote = getAdmissionConfirmation(onsen.admission) ? undefined : onsen.admission.note;
  const hasFeatures = spring.tags.length > 0 || Boolean(description || spring.note || onsen.maniacFact);
  const runnerUpList = suggestion?.runnerUps
    .map(({ id, score }) => ({ score, onsen: allOnsen.find((item) => item.id === id) }))
    .filter((item): item is { score: number; onsen: Onsen } => item.onsen !== undefined) ?? [];

  const features = hasFeatures && (
    <section className={styles.section} aria-labelledby="onsen-features-title">
      {!mobile && (
        <h3 className={styles.sectionTitle} id="onsen-features-title"><AosagiText>温泉の特徴</AosagiText></h3>
      )}
      {spring.tags.length > 0 && (
        <ul className={styles.tags} aria-label="泉質・湯の特徴">
          {spring.tags.map((tag) => <li key={tag}><AosagiText>{tag}</AosagiText></li>)}
        </ul>
      )}
      {description && <p className={styles.featureCopy}>{description}</p>}
      {spring.note && <p className={styles.featureCopy}>{spring.note}</p>}
      {onsen.maniacFact && <p className={styles.featureCopy}>{onsen.maniacFact}</p>}
    </section>
  );

  return (
    <section
      ref={sectionRef}
      className={styles.card}
      data-compact={resizeHandle ? true : undefined}
      id="onsen-detail"
      tabIndex={-1}
      aria-labelledby="onsen-detail-title"
    >
      <header className={styles.titleBar}>
        {resizeHandle}
        <h2 className={styles.name} id="onsen-detail-title"><AosagiText>{onsen.name}</AosagiText></h2>
      </header>
      <div className={styles.overview}>
        <p className={styles.location}>
          <span><AosagiText>{`${onsen.area}・${onsen.subArea}`}</AosagiText></span>
          <span className={styles.access}><AosagiText>{onsen.access}</AosagiText></span>
        </p>
      </div>

      {mobile && sheetExpanded && !resizeHandle && photos && (
        <div className={styles.photos} role="group" aria-label="施設の写真">
          {photos.map(({ src, alt }) => (
            <img key={src} src={src} alt={alt} loading="lazy" decoding="async" />
          ))}
        </div>
      )}

      <div className={styles.summary}>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt><AosagiText>料金</AosagiText></dt>
            <dd
              className={styles.admission}
              aria-describedby={admissionNote ? "onsen-admission-note" : undefined}
            >
              <AdmissionPrice admission={onsen.admission} variant="detail" />
            </dd>
          </div>
          <div className={`${styles.fact} ${styles.hoursFact}`}>
            <dt><AosagiText>営業時間</AosagiText></dt>
            <dd><OperatingHours hours={onsen.hours} /></dd>
          </div>
          <div className={styles.fact}>
            <dt><AosagiText>泉質</AosagiText></dt>
            <dd>
              {(spring.name?.split("／") ?? ["泉質名は未確認"]).map((name) => (
                <div key={name}><AosagiText>{name}</AosagiText></div>
              ))}
            </dd>
          </div>
          {contact && (
            <div className={styles.fact}>
              <dt><AosagiText>電話番号</AosagiText></dt>
              <dd>
                <a className={styles.phoneNumber} href={contact.href}>{contact.number}</a>
                {contact.label && <span className={styles.phoneLabel}>{contact.label}</span>}
              </dd>
            </div>
          )}
        </dl>
        {admissionNote && (
          <p className={styles.admissionNote} id="onsen-admission-note">{admissionNote}</p>
        )}
        <div className={styles.sources}>
          {Array.from(sources, ([url, labels]) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              <AosagiText>{`${labels.join("・")}の出典`}</AosagiText> <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>

      {suggestion && (
        <section className={styles.recommendation} aria-labelledby="onsen-recommendation-title">
          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle} id="onsen-recommendation-title"><AosagiText>AIのおすすめ理由</AosagiText></h3>
            <span className={styles.match}>一致度 <strong>{suggestion.matchScore}%</strong></span>
          </div>
          <p className={styles.copy}>{suggestion.reason}</p>

          {suggestion.routine.length > 0 && (
            <div className={styles.recommendationPart}>
              <h4 className={styles.subsectionTitle}><AosagiText>おすすめの入り方</AosagiText></h4>
              <ol className={styles.routine}>
                {suggestion.routine.map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            </div>
          )}
          {suggestion.afterCombo && (
            <div className={styles.recommendationPart}>
              <h4 className={styles.subsectionTitle}><AosagiText>湯上がりの立ち寄り候補</AosagiText></h4>
              <p className={styles.copy}>{suggestion.afterCombo}</p>
            </div>
          )}
        </section>
      )}

      {mobile && hasFeatures ? (
        <details key={onsen.id} className={styles.more} open={sheetExpanded}>
          <summary id="onsen-features-title" onClick={(event) => {
            if (!onSheetExpandedChange) return;
            if (sheetExpanded && expandedBySummary.current !== event.currentTarget) return;

            event.preventDefault();
            expandedBySummary.current = sheetExpanded ? null : event.currentTarget;
            onSheetExpandedChange(!sheetExpanded);
          }}>
            <AosagiText>温泉の特徴</AosagiText>
          </summary>
          {features}
        </details>
      ) : features}

      {runnerUpList.length > 0 && (
        <section className={styles.section} aria-labelledby="onsen-alternatives-title">
          <h3 className={styles.sectionTitle} id="onsen-alternatives-title"><AosagiText>次点の候補</AosagiText></h3>
          <div className={styles.alternatives}>
            {runnerUpList.map(({ onsen: item, score }) => (
              <button
                key={item.id}
                type="button"
                className={styles.alternative}
                onClick={() => onSelectOnsen(item.id)}
              >
                <span className={styles.alternativeBody}>
                  <strong><AosagiText>{item.name}</AosagiText></strong>
                  <span className={styles.alternativeMeta}>
                    <span>{item.area}・{item.subArea}</span>
                    <span><AdmissionPrice admission={item.admission} /></span>
                  </span>
                </span>
                <span className={styles.alternativeScore} aria-label={`一致度 ${score}%`}>{score}%</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {onToggleFavorite && (
        <div className={styles.favoriteFooter}>
          <button
            type="button"
            className={styles.favoriteButton}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `${onsen.name}をお気に入りから外す` : `${onsen.name}をお気に入りに追加`}
            title={isFavorite ? "お気に入りから外す" : "お気に入りに追加"}
            onClick={onToggleFavorite}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              fill={isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20.5s-7.5-4.7-9.3-9C1.3 8.1 3.4 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.9 1.5-1.8 3.2-2.9 5.2-2.9 3.4 0 5.5 3.3 4.1 6.7-1.8 4.3-9.3 9-9.3 9z" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
