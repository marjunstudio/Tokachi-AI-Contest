import { useState } from "react";
import { getOnsenContact } from "../data/onsenContacts";
import { getOnsenWebsite } from "../data/onsenWebsites";
import type { Onsen } from "../types/onsen";
import { AosagiText } from "./AosagiText";
import styles from "./FacilityActions.module.css";

const GOOGLE_G = "https://www.google.com/images/branding/googleg/1x/googleg_standard_color_128dp.png";
const GOOGLE_MAPS_ICON = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Google_Maps_icon_%282026%29.svg/250px-Google_Maps_icon_%282026%29.svg.png";
const APPLE_MAPS_ICON = "https://help.apple.com/assets/61E896C86D96157965400946/61E896C96D9615796540094D/zh_CN/ebefa50b854ad64af642633738b93d75.png";

export function FacilityActions({ onsen }: { onsen: Onsen }) {
  const [googleLogoFailed, setGoogleLogoFailed] = useState(false);
  const [googleMapsIconFailed, setGoogleMapsIconFailed] = useState(false);
  const [appleMapsIconFailed, setAppleMapsIconFailed] = useState(false);
  const [shareStatus, setShareStatus] = useState<{ id: string; copied: boolean }>();
  const status = shareStatus?.id === onsen.id ? shareStatus : undefined;
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${onsen.name} ${onsen.area}`)}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(onsen.mapQuery)}`;
  const appleMapsUrl = `https://maps.apple.com/place?coordinate=${onsen.coords.lat},${onsen.coords.lng}&name=${encodeURIComponent(onsen.name)}`;
  const contact = getOnsenContact(onsen.id);
  const website = getOnsenWebsite(onsen);
  const callLabel = contact && `${contact.label ?? onsen.name}に電話`;

  async function shareFacility() {
    setShareStatus(undefined);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: onsen.name, url: onsen.sourceUrl });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(onsen.sourceUrl);
      setShareStatus({ id: onsen.id, copied: true });
    } catch {
      setShareStatus({ id: onsen.id, copied: false });
    }
  }

  return (
    <div className={styles.titleActions}>
      <a
        href={searchUrl}
        className={styles.iconButton}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Googleで施設を検索"
        title="Googleで施設を検索"
      >
        {googleLogoFailed ? <span className={styles.googleFallback} aria-hidden="true">G</span> : (
          <img src={GOOGLE_G} alt="" width="18" height="18" referrerPolicy="no-referrer" onError={() => setGoogleLogoFailed(true)} />
        )}
      </a>
      <a
        href={googleMapsUrl}
        className={styles.iconButton}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Google マップで施設を開く"
        title="Google マップで施設を開く"
      >
        {googleMapsIconFailed ? <span className={styles.googleMapsFallback} aria-hidden="true">📍</span> : (
          <img src={GOOGLE_MAPS_ICON} alt="" width="22" height="22" referrerPolicy="no-referrer" onError={() => setGoogleMapsIconFailed(true)} />
        )}
      </a>
      <a
        href={appleMapsUrl}
        className={styles.iconButton}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Appleマップで施設を開く"
        title="Appleマップで施設を開く"
      >
        {appleMapsIconFailed ? <span className={styles.appleMapsFallback} aria-hidden="true">➤</span> : (
          <img src={APPLE_MAPS_ICON} alt="" width="22" height="22" referrerPolicy="no-referrer" onError={() => setAppleMapsIconFailed(true)} />
        )}
      </a>
      <a
        href={website.url}
        className={styles.iconButton}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={website.label}
        title={website.label}
      >
        <span className={styles.websiteIcon} aria-hidden="true" />
      </a>
      {contact && (
        <a
          href={contact.href}
          className={styles.iconButton}
          aria-label={callLabel}
          title={`${callLabel}（${contact.number}）`}
        >
          <span className={styles.phoneIcon} aria-hidden="true" />
        </a>
      )}
      <button type="button" className={styles.iconButton} onClick={shareFacility} aria-label="施設を共有" title="施設を共有">
        {status?.copied ? (
          <span className={styles.copiedIcon} aria-hidden="true" />
        ) : (
          <span className={styles.shareIcon} aria-hidden="true"><span /></span>
        )}
      </button>
      <div className={styles.shareStatus} role="status">
        {status && (status.copied ? <AosagiText>施設リンクをコピーしました</AosagiText> : (
          <label><AosagiText>施設リンク</AosagiText> <input readOnly value={onsen.sourceUrl} onFocus={(event) => event.currentTarget.select()} /></label>
        ))}
      </div>
    </div>
  );
}
