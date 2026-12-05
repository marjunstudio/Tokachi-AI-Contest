"""data/ の KML から、再生マップ用の data.js を作る。
使い方: python3 -I replay/build_data.py  （snow-removal-research/ で実行）
"""
import html, json, re, sys, datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
SEASONS = [
    # (id, 表示名, KML, 年の決め方: 月 -> 年)
    ("2024-25", "2024-25（2025年2月の記録的大雪）", "obihiro-haisetsu-R6-2024-25.kml", lambda m: 2025 if m < 7 else 2024),
    ("2023-24", "2023-24（普段の冬）", "obihiro-haisetsu-R5-2023-24.kml", lambda m: 2024 if m < 7 else 2023),
]
DATE_RE = re.compile(r"^\s*(?:令和\d+年)?\s*(\d{1,2})\s*[/月]\s*(\d{1,2})")
# 先頭の日付だけを消す（「2/6･3/7 」「令和6年2月1～3日」など）。路線名の先頭の数字や「日」は残す
DATE_TOKENS_RE = re.compile(
    r"^\s*(?:令和\d+年)?\s*\d{1,2}\s*[/月]\s*\d{1,2}日?"
    r"(?:\s*[～~･・]\s*(?:\d{1,2}\s*[/月]\s*)?\d{1,2}日?)*\s*")


def placemarks(folder_xml):
    for pm in re.findall(r"<Placemark>(.*?)</Placemark>", folder_xml, re.S):
        m = re.search(r"<name>(.*?)</name>", pm, re.S)
        name = re.sub(r"\s+", " ", html.unescape(m.group(1))).strip() if m else ""
        lines = []
        for co in re.findall(r"<coordinates>(.*?)</coordinates>", pm, re.S):
            pts = []
            for x in co.split():
                lon, lat = map(float, x.split(",")[:2])
                pts.append([round(lat, 5), round(lon, 5)])
            if len(pts) >= 2:
                lines.append(pts)
        yield name, lines


def main():
    out = {"seasons": [], "areas": []}
    for sid, label, fname, year_of in SEASONS:
        t = (BASE / "data" / fname).read_text(encoding="utf-8")
        segs, skipped = [], []
        for folder in re.findall(r"<Folder>(.*?)</Folder>", t, re.S):
            fname_m = re.search(r"<name>(.*?)</name>", folder)
            fname_s = fname_m.group(1) if fname_m else ""
            for name, lines in placemarks(folder):
                if fname_s == "エリア界":
                    if sid == "2024-25":
                        out["areas"].extend(lines)
                    continue
                dm = DATE_RE.match(name)
                if not dm or not lines:
                    skipped.append(name)
                    continue
                mo, d = int(dm.group(1)), int(dm.group(2))
                # 冬（11〜4 月）以外や、ありえない日付は打ち間違いとして除外する
                try:
                    date = datetime.date(year_of(mo), mo, d)
                except ValueError:
                    date = None
                if date is None or mo not in (11, 12, 1, 2, 3, 4):
                    skipped.append(name)
                    continue
                # 路線名: 「2/6　西5号南乙線」「令和6年1月17日（駅北ロータリ）」の両方に対応
                road = DATE_TOKENS_RE.sub("", name).strip("（）() 　") or name
                segs.append({"date": date.isoformat(), "name": road, "label": name, "lines": lines})
        segs.sort(key=lambda s: s["date"])
        out["seasons"].append({"id": sid, "label": label, "segments": segs})
        print(f"{sid}: {len(segs)} 本, 日付が読めず除外 {len(skipped)} 本 {skipped[:5]}", file=sys.stderr)
    js = "// build_data.py が作ったファイル。手で直さない\nwindow.HAISETSU = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (BASE / "replay" / "data.js").write_text(js, encoding="utf-8")
    print(f"data.js: {len(js)//1024} KB", file=sys.stderr)
    # データを埋め込んだ 1 ファイル版（スマホに送る・ダウンロードしてすぐ開く用）
    page = (BASE / "replay" / "index.html").read_text(encoding="utf-8")
    tag = '<script src="data.js"></script>'
    if tag not in page:
        sys.exit("index.html に data.js の読み込みが見つからない")
    one = page.replace(tag, "<script>\n" + js + "</script>")
    (BASE / "replay" / "haisetsu-replay-1file.html").write_text(one, encoding="utf-8")
    print(f"haisetsu-replay-1file.html: {len(one)//1024} KB", file=sys.stderr)


if __name__ == "__main__":
    main()
