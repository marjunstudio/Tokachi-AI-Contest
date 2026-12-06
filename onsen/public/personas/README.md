# ペルソナのキャラ絵

AI ソムリエのペルソナ 5 人 × 表情 8 種類。場所は `server/personaCatalog.ts` の `personaImageUrl()` で作れる。

- `<人>/<表情>-face.webp`: 顔まわり 256×256（丸いアイコン向き）
- `<人>/<表情>.webp`: 全体 512×512（ソムリエは湯桶まで入る）
- 人: sommelier（温泉ソムリエ）/ joren（銭湯の常連おやじ）/ saunner（サウナー）/ guide（観光案内のお姉さん）/ toji（湯治の先生）
- 表情: normal / thinking / smile / confident / caring / troubled / surprised / sorry

作り方: ローカルの画像生成 AI で作成（土台は illustrious_pencil-XL、表情の差分は Qwen-Image-Edit-2511）。
illustrious_pencil-XL は、作った画像の商用利用が可・作者表記不要（Civitai の登録、2026-12-05 確認）。
各表情 3 通り以上の候補から 1 枚を選んでいる。候補の全部は別に共有する。
