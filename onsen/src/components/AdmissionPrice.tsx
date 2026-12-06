import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { formatAdmission, formatAdmissionLines, getAdmissionConfirmation } from "../lib/admission";
import type { Admission } from "../types/onsen";
import styles from "./AdmissionPrice.module.css";

export function AdmissionPrice({
  admission,
  variant = "summary"
}: { admission: Admission; variant?: "summary" | "detail" }) {
  const confirmation = getAdmissionConfirmation(admission);
  const price = formatAdmission(admission, variant);
  const rates = variant === "detail" && admission.kind === "fee" && admission.alternatives?.length
    ? formatAdmissionLines(admission)
    : null;
  const hasMultipleRates = rates !== null;
  const priceBox = useRef<HTMLSpanElement>(null);
  const priceMeasure = useRef<HTMLSpanElement>(null);
  const [wrapRates, setWrapRates] = useState(false);

  useLayoutEffect(() => {
    const box = priceBox.current;
    const measure = priceMeasure.current;
    if (!hasMultipleRates || !box || !measure) return;

    const updateLayout = () => {
      setWrapRates(measure.getBoundingClientRect().width > box.getBoundingClientRect().width);
    };

    updateLayout();
    const observer = new ResizeObserver(updateLayout);
    observer.observe(box);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [hasMultipleRates, price]);

  return (
    <span className={rates ? `${styles.price} ${styles.responsiveRates}` : styles.price} ref={priceBox}>
      {confirmation && variant === "summary" && (
        <>
          <span className={styles.warning} title={`料金は要確認。${confirmation}`} aria-hidden="true">
            <span className={styles.warningMark}>!</span>
          </span>
          <span className={styles.visuallyHidden}>料金は要確認。{confirmation} </span>
        </>
      )}
      {rates && (
        <span className={styles.rateMeasurement} aria-hidden="true">
          <span ref={priceMeasure}>{price}</span>
        </span>
      )}
      {rates && wrapRates ? rates.map((rate, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {rate}
        </Fragment>
      )) : price}
      {confirmation && variant === "detail" && (
        <>
          {" "}
          <span className={styles.confirmationLabel} title={confirmation}>
            <span className={styles.noteMark} aria-hidden="true">※</span>
            <span className={styles.confirmationText}>料金は要確認</span>
          </span>
          <span className={styles.confirmationNote}>この料金は、正確ではない可能性があります。</span>
        </>
      )}
    </span>
  );
}
