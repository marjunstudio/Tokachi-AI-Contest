import type { Onsen } from "../types/onsen";

export type OperatingStatus = "open" | "closed" | "temporary" | "unknown";
export type OperatingDisplayStatus = OperatingStatus | "closing-soon";
type DayPlan = string | null;

const CLOSING_SOON_MINUTES = 60;
const MINUTES_PER_DAY = 24 * 60;
const MILLISECONDS_PER_DAY = MINUTES_PER_DAY * 60_000;
const JAPAN_TIME_OFFSET = 9 * 60 * 60_000;
const CLOCK = "(?:翌)?\\d{1,2}:[0-5]\\d";
const HOURS_RANGE = new RegExp("(" + CLOCK + ")\\s*[〜～~]\\s*(" + CLOCK + ")");
const OPENING_TIME = new RegExp("(" + CLOCK + ")\\s*から");
const LAST_ADMISSION = new RegExp("最終受付\\s*(" + CLOCK + ")");

// 内閣府「国民の祝日について」 https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
const holidaysByYear: Partial<Record<number, ReadonlySet<number>>> = {
  2026: new Set([101, 112, 211, 223, 320, 429, 503, 504, 505, 506, 720, 811, 921, 922, 923, 1012, 1103, 1123]),
  2027: new Set([101, 111, 211, 223, 321, 322, 429, 503, 504, 505, 719, 811, 920, 923, 1011, 1103, 1123])
};

function calendarDay(date: Date) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const weekday = date.getUTCDay();
  const monthDay = month * 100 + day;
  const holiday = holidaysByYear[year]?.has(monthDay);
  return {
    year, month, day, weekday, monthDay, holiday,
    date: date.toISOString().slice(0, 10),
    weekendOrHoliday: weekday === 0 || weekday === 6 ? true : holiday
  };
}

export function getOperatingClock(now: Date) {
  const local = new Date(now.getTime() + JAPAN_TIME_OFFSET);
  return {
    today: calendarDay(local),
    yesterday: calendarDay(new Date(local.getTime() - MILLISECONDS_PER_DAY)),
    dayBeforeYesterday: calendarDay(new Date(local.getTime() - 2 * MILLISECONDS_PER_DAY)),
    minute: local.getUTCHours() * 60 + local.getUTCMinutes()
  };
}

type CalendarDay = ReturnType<typeof calendarDay>;

function weekendHours(day: CalendarDay, weekday: string, weekend: string): DayPlan {
  return day.weekendOrHoliday === undefined ? "unknown" : day.weekendOrHoliday ? weekend : weekday;
}

function shiftedDayOff(day: CalendarDay, previous: CalendarDay, weekday: number, week?: number) {
  const isUsualDayOff = (date: CalendarDay) =>
    date.weekday === weekday && (week === undefined || Math.ceil(date.day / 7) === week);
  if (isUsualDayOff(day)) return day.holiday === undefined ? "unknown" : day.holiday ? undefined : null;
  if (isUsualDayOff(previous)) return previous.holiday === undefined ? "unknown" : previous.holiday ? null : undefined;
  return undefined;
}

// 通常は掲載済みの営業時間を使い、曜日別・季節別などの例外だけ定義する。
const scheduleOverrides: Partial<Record<string, (day: CalendarDay, previous: CalendarDay) => DayPlan | undefined>> = {
  asahiyu: ({ weekday }) => weekday === 0 ? undefined : "13:00〜23:00（最終受付 22:30）",
  himawari: ({ weekday }) => weekday === 0 || weekday === 6 ? "11:00〜23:30" : "11:00〜23:00",
  konan: ({ weekday, day }) => weekday === 3 && day <= 7 ? "6:00〜11:00／17:00〜23:00" : undefined,
  hananoyu: (day) => weekendHours(day, "11:00〜23:00（最終受付 22:30）", "10:00〜24:00（最終受付 23:30）"),
  boston: ({ weekday }) => weekday === 1 ? "12:00〜22:00" : undefined,
  tomonoyu: ({ weekday }) => weekday === 1 ? null : undefined,
  "tokachigawa-first": ({ weekday }) => weekday === 1 || weekday === 4 ? "13:30〜21:00" : undefined,
  daiheigen: (day) => weekendHours(day, "15:00〜21:00（最終受付 20:00）", "13:00〜21:00（最終受付 20:00）"),
  kangetsuen: ({ weekday }) => weekday === 6 ? "5:00〜8:00／13:00〜15:00／18:00〜21:00" : undefined,
  "tetora-tokachigawa": ({ weekday }) => weekday === 2 ? "6:00〜9:00／17:00〜24:00（最終受付 23:00）" : undefined,
  "hanac-footbath": ({ month, day }) => {
    if ((month === 4 || month === 10) && day >= 21) return "unknown";
    return month >= 5 && month <= 10 ? undefined : null;
  },
  "kamishihoro-fureai": (day) => day.weekday === 1 && (day.day <= 7 || (day.day >= 15 && day.day <= 21))
    ? null : weekendHours(day, "14:00〜22:00", "13:00〜22:00"),
  "nukabira-yumotokan": ({ weekday }) => weekday >= 2 && weekday <= 4 ? null : undefined,
  "nukabira-youth": () => "unknown",
  "horoka-kanoya": ({ month }) => month >= 5 && month <= 10
    ? "10:00〜18:00（最終受付 17:30）" : "10:00〜16:00（最終受付 15:30）",
  // 然別峡かんの温泉の公式発表。春以降の営業再開日は改めて告知される。
  kanno: ({ date, weekday }) => {
    if (date > "2027-04-15") return "unknown";
    if (date >= "2026-11-29") return "temporary";
    return weekday === 2 ? null : "12:00〜17:00";
  },
  shikanoyu: ({ month }) => month >= 7 && month <= 9 ? "unknown" : null,
  // しかりべつ湖コタン2027の開催期間。入浴時間は掲載済みの案内に基づく。
  kotan: ({ date, month, weekday }) => {
    if (date < "2026-12-01" || date >= "2028-01-01") return "unknown";
    if (date < "2027-01-28" || date > "2027-03-14") return null;
    return (weekday === 4 ? "12:00" : "9:00") + (month === 3 ? "〜17:50" : "〜19:50");
  },
  // レイク・イン公式の日帰り入浴、2026年12月の案内。
  kuttari: (day) => {
    if (day.date === "2026-12-31" || day.date === "2027-01-01") return "12:00〜21:00";
    if (day.date < "2026-12-01" || day.date > "2026-12-31") return "unknown";
    return day.weekday === 1 ? null : weekendHours(day, "14:00〜22:00（最終受付 21:00）", "12:00〜22:00（最終受付 21:00）");
  },
  "shintoku-ekimae": ({ monthDay }) => monthDay >= 101 && monthDay <= 102 ? "temporary" : undefined,
  // 更別村公式の休館日と日帰り入浴時間。
  sarabetsu: (day) => {
    if (day.monthDay === 1231 || day.monthDay <= 103) return "temporary";
    if (day.weekday === 1) return day.holiday === undefined ? "unknown" : day.holiday ? undefined : null;
    return undefined;
  },
  bansei: ({ month, weekday }) => (month >= 10 || month <= 3) && weekday === 2 ? null : undefined,
  meto: ({ weekday }) => weekday === 1 ? null : undefined,
  ginganoyu: (day, previous) => {
    if (day.monthDay <= 103) return "temporary";
    const dayOff = shiftedDayOff(day, previous, 1);
    if (dayOff !== undefined) return dayOff;
    return day.month >= 5 && day.month <= 10
      ? "13:00〜21:00（最終受付 20:30）" : "13:00〜20:00（最終受付 19:30）";
  },
  rushin: (day, previous) => {
    const dayOff = shiftedDayOff(day, previous, 1, 3);
    if (dayOff !== undefined) return dayOff;
    return day.month >= 4 ? "11:00〜21:00（最終受付 20:30）" : "11:00〜20:00（最終受付 19:30）";
  },
  // ガーデンスパ公式の冬季・年末年始案内。
  tokachigawa: (day, previous) => {
    if (day.date < "2026-12-01" || day.date > "2027-04-30") return "unknown";
    if (day.date <= "2026-12-06") return "9:00〜18:00（最終受付 17:00）";
    if (day.date === "2027-01-01") return "temporary";
    if (day.date === "2026-12-31" || day.date === "2027-01-02") return "9:00〜14:00";
    const dayOff = shiftedDayOff(day, previous, 2);
    if (dayOff !== undefined) return dayOff;
    return day.date >= "2026-12-26" && day.date <= "2026-12-30"
      ? "9:00〜18:00（最終受付 17:00）" : "9:00〜19:00（最終受付 18:00）";
  }
};

function minutes(time: string) {
  const [hour, minute] = time.replace(/^翌/, "").split(":").map(Number);
  return hour * 60 + minute + (time.startsWith("翌") ? MINUTES_PER_DAY : 0);
}

function parseWindows(hours: string) {
  return hours.normalize("NFKC").split(/[/\n]/u).flatMap((line) => {
    const [main, note = ""] = line.split("(");
    const range = main.match(HOURS_RANGE);
    const last = note.match(LAST_ADMISSION)?.[1];
    const opening = range?.[1] ?? main.match(OPENING_TIME)?.[1];
    const closing = range?.[2] ?? last;
    if (!opening || !closing) return [];

    const start = minutes(opening) % MINUTES_PER_DAY;
    let end = minutes(closing);
    if (end < start) end += MINUTES_PER_DAY;
    const cutoff = last ? minutes(last) : end;
    const admissionEnd = cutoff >= start ? Math.min(end, cutoff) : end;
    return [{ start, end, admissionEnd, hasClosingTime: Boolean(range) }];
  });
}

function getDayPlan(onsen: Onsen, day: CalendarDay, previous: CalendarDay): DayPlan {
  const override = scheduleOverrides[onsen.id]?.(day, previous);
  return override === undefined ? onsen.hours : override;
}

export function getOnsenDisplayDayPlan(onsen: Onsen, clock: ReturnType<typeof getOperatingClock>) {
  const dayPlan = getDayPlan(onsen, clock.today, clock.yesterday);
  if (onsen.access === "利用条件は要確認" || dayPlan === "unknown") return { status: "unknown" as const };
  if (dayPlan === "temporary") return { status: "temporary" as const };
  const windows = dayPlan ? parseWindows(dayPlan) : [];
  if (dayPlan && !windows.length) return { status: "unknown" as const };
  return { status: "scheduled" as const, windows, uncertainWhenOpen: /不定休|臨時休館あり/u.test(onsen.hours) };
}

function getOperatingState(onsen: Onsen, clock: ReturnType<typeof getOperatingClock>, byAdmission: boolean): {
  status: OperatingStatus;
  minutesUntilClose?: number;
} {
  const today = getOnsenDisplayDayPlan(onsen, clock);
  if (today.status !== "scheduled") return { status: today.status };

  const yesterday = getDayPlan(onsen, clock.yesterday, clock.dayBeforeYesterday);
  const previousWindows = yesterday ? parseWindows(yesterday) : [];
  const active = [
    ...today.windows.map((window) => ({ window, now: clock.minute })),
    ...previousWindows.map((window) => ({ window, now: clock.minute + MINUTES_PER_DAY }))
  ].filter(({ window, now }) => window.start <= now && now < (byAdmission ? window.admissionEnd : window.end));
  if (!active.length) return { status: "closed" };
  if (today.uncertainWhenOpen) return { status: "unknown" };
  const minutesUntilClose = active.every(({ window }) => window.hasClosingTime)
    ? Math.max(...active.map(({ window, now }) => window.end - now))
    : undefined;
  return { status: "open", minutesUntilClose };
}

export function getOnsenOperatingStatus(onsen: Onsen, clock: ReturnType<typeof getOperatingClock>): OperatingStatus {
  return getOperatingState(onsen, clock, true).status;
}

export function getOnsenOperatingDisplayStatus(onsen: Onsen, clock: ReturnType<typeof getOperatingClock>): OperatingDisplayStatus {
  const { status, minutesUntilClose } = getOperatingState(onsen, clock, false);
  return status === "open" && minutesUntilClose !== undefined && minutesUntilClose <= CLOSING_SOON_MINUTES
    ? "closing-soon"
    : status;
}
