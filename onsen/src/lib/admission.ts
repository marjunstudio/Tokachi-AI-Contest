import type { Admission } from "../types/onsen";

const yenFormat = new Intl.NumberFormat("ja-JP");

function formatRate({ yen, condition }: { yen: number; condition?: string }): string {
  const amount = `${yenFormat.format(yen)}円`;
  return condition ? `${condition} ${amount}` : amount;
}

export function formatAdmission(admission: Admission, variant: "summary" | "detail" = "detail"): string {
  if (admission.kind !== "fee") {
    return {
      free: "無料",
      stay: "日帰り入浴なし",
      unknown: "料金不明"
    }[admission.kind];
  }

  const label = admission.label ?? "大人";
  if (variant === "summary") return `${label} ${formatRate({ yen: admission.yen })}`;

  const rates = [admission, ...(admission.alternatives ?? [])].map(formatRate);
  return `${label} ${rates.join("／")}`;
}

export function formatAdmissionLines(admission: Extract<Admission, { kind: "fee" }>): string[] {
  const label = admission.label ?? "大人";
  return [admission, ...(admission.alternatives ?? [])].map((rate) => `${label} ${formatRate(rate)}`);
}

export function getAdmissionConfirmation(admission: Admission): string | undefined {
  if (admission.kind === "unknown") return admission.note ?? "日帰り入浴の料金は施設にご確認ください。";
  if (admission.kind === "fee" && admission.needsConfirmation) {
    return admission.note ?? "掲載時点の料金です。現在の料金は施設にご確認ください。";
  }
}

export function isBudgetAdmission(admission: Admission): boolean {
  if (admission.kind !== "fee" || admission.label) return false;
  return [admission, ...(admission.alternatives ?? [])].some(({ yen }) => yen > 0 && yen <= 550);
}
