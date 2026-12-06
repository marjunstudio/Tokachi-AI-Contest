interface SpringDetails {
  name?: string;
  properties?: readonly string[];
  sourceUrl?: string;
  note?: string;
}

export const ONSEN_SPRINGS: Readonly<Partial<Record<string, SpringDetails>>> = {
  "asahiyu": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "源泉かけ流し", "加水なし", "加温なし", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/asahi/",
    note: "シャワーにも温泉を使用。"
  },
  "himawari": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性", "pH 8.8", "源泉温度 38.2℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1069663.html",
    note: "2020年の温泉分析書に基づく。"
  },
  "tanukinosato": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "源泉かけ流し", "自噴", "アルカリ性", "pH 8.9", "源泉温度 42.3℃"],
    sourceUrl: "https://onsen-analysis.com/onsen/tanuki-no-sato/source/dbe3c299-4bb6-468b-9ee5-a2e90d49ebed"
  },
  "roma": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "源泉かけ流し", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/ro-ma/"
  },
  "suikoen": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "一部浴槽は源泉かけ流し", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/suikouen/"
  },
  "konan": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "源泉かけ流し", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/kounan/"
  },
  "yayoinoyu": {
    name: "ナトリウム－塩化物泉",
    properties: ["源泉かけ流し", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://yayoinoyu.com/sp/guide/"
  },
  "hokkaidohotel": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/hokkaidohotel/"
  },
  "hounomai": {
    name: "ナトリウム－炭酸水素塩泉",
    properties: ["モール泉", "源泉かけ流し", "中性", "低張性"],
    sourceUrl: "https://www.hounomai.com/onsen.html"
  },
  "yuyukan": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://www.makubetsu.co.jp/spa/"
  },
  "hananoyu": {
    name: "ナトリウム－塩化物泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "高温泉", "源泉温度 47.2℃"],
    sourceUrl: "https://www.route-inn.co.jp/hananoyu-makubetsu/onsen.html"
  },
  "boston": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性", "低張性", "高温泉", "源泉温度 43.5℃"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/boston/"
  },
  "tomonoyu": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/tomono/"
  },
  "superhotel-obihiro": {
    name: "ナトリウム－塩化物泉",
    properties: ["モール泉", "運び湯"],
    sourceUrl: "https://www.superhotel.co.jp/onsen/",
    note: "源泉はしほろ温泉。"
  },
  "jiyugaoka": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/jiyu-gaoka/"
  },
  "fukui": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "源泉かけ流し", "加温なし", "アルカリ性"],
    sourceUrl: "https://www.fukuihotel.co.jp/spa/",
    note: "湧出口の温度は45℃。"
  },
  "gardens": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/gardenshotel/"
  },
  "cabin": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性"],
    sourceUrl: "https://cabin.kenhotels.com/obihiro/spa/"
  },
  "routeinn-obihiro": {
    name: "ナトリウム－塩化物泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/route-inn/",
    note: "施設の大浴場案内は加水・加温あり、循環式と記載。"
  },
  "shirakaba": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/shirakaba/",
    note: "観光協会では微黄色の源泉100%と案内。"
  },
  "midorigaoka": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://obikan.jp/nighttime/onsenkyo/midorigaoka/"
  },
  "dormy-obihiro": {
    name: "単純温泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://dormy-hotels.com/dormyinn/hotels/obihiro/spa/",
    note: "施設公式の泉質表記を採用。"
  },
  "tokachigawa": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "弱アルカリ性", "低張性"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1069442.html",
    note: "温泉集中管理施設から引いた混合源泉を使用。"
  },
  "tokachigawa-first": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "pH 7.9", "源泉温度 54.8℃"],
    sourceUrl: "https://www.daiichihotel.com/toyotei/onsen/",
    note: "公式の泉質表に記載された混合源泉の値です。"
  },
  "daiheigen": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉"],
    sourceUrl: "https://obikan.jp/post_spot/3818/"
  },
  "sasai": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "一部浴槽は源泉かけ流し", "弱アルカリ性", "低張性", "pH 7.9", "源泉温度 54.8℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1068987.html",
    note: "館内掲示の温泉分析書による混合源泉の値です。大浴槽などでかけ流し。一部の浴槽では加水・循環があります。"
  },
  "sanyuan": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "pH 7.9", "源泉温度 54.8℃"],
    sourceUrl: "https://www.daiichihotel.com/sanyoan/onsen/",
    note: "公式の泉質表に記載された混合源泉の値です。"
  },
  "kangetsuen": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "pH 7.9", "源泉温度 54.8℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1069331.html",
    note: "館内掲示の温泉分析書による混合源泉の値です。"
  },
  "fuji-tokachigawa": {
    name: "単純温泉",
    properties: ["モール泉", "源泉かけ流し", "自家源泉", "加温なし"],
    sourceUrl: "https://travel.rakuten.co.jp/HOTEL/18664/18664_onsen.html"
  },
  "tetora-tokachigawa": {
    name: "弱アルカリ性・低張性・冷鉱泉",
    properties: ["自家源泉", "弱アルカリ性", "低張性", "冷鉱泉"],
    sourceUrl: "https://tokachigawa.e-tetora.com/facil/",
    note: "施設公式の表記。成分による泉質分類は未確認です。"
  },
  "denen": {
    name: "単純温泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "pH 7.6", "源泉温度 29.7℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/6701644.html",
    note: "館内掲示の温泉分析書に基づきます。浴槽には加温して使用しています。"
  },
  "seijyakubow": {
    name: "単純温泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "源泉温度 26.2℃"],
    sourceUrl: "https://onsen-analysis.com/onsen/tokachigawa/source/f11daaa7-2183-4836-b93e-e7676b7e51e1",
    note: "公式温泉ページで全浴槽にモール泉を源泉かけ流しと案内。"
  },
  "marumigaoka": {
    name: "アルカリ性単純温泉／単純温泉",
    properties: ["モール泉", "源泉かけ流し"],
    sourceUrl: "https://realonsen.com/marumigaoka/",
    note: "2本の源泉を使用。大浴槽は炭酸水素塩・塩化物系、小浴槽は炭酸水素塩系の単純温泉です。個室家族風呂は温度調整のため加水があります。"
  },
  "obihiro-resort": {
    name: "ナトリウム－炭酸水素塩・塩化物泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "源泉温度 46.1℃"],
    sourceUrl: "https://yuru-to.net/detail.php?oid=2905",
    note: "施設公式でもモール泉と源泉かけ流しを確認。"
  },
  "hanac-footbath": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "pH 7.9", "源泉温度 54.8℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1069411.html",
    note: "公開された足湯の温泉分析書による混合源泉の値です。源泉かけ流しは観光協会でも確認。"
  },
  "shihoro-ryokufu": {
    name: "ナトリウム－塩化物泉",
    properties: ["モール泉", "源泉かけ流し", "弱アルカリ性", "低張性", "源泉温度 49.6℃"],
    sourceUrl: "https://www.shihoro-spa.co.jp/hot_spring/",
    note: "一部で温度調整のため地下水を使用しています。"
  },
  "kamishihoro-fureai": {
    name: "アルカリ性単純温泉",
    properties: ["アルカリ性"],
    sourceUrl: "https://www.kamishihoro.jp/sp/fureaiplaza"
  },
  "nukabirakan": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し"],
    sourceUrl: "https://gensenbank.com/onsen/fa433c8d-ff34-45ac-abbd-29df43c714e8",
    note: "内湯は通年、露天風呂は夏季に加水。"
  },
  "nukabira-hotel": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し"],
    sourceUrl: "https://www.ryokan.or.jp/inn/01370"
  },
  "nukabira-yumotokan": {
    name: "ナトリウム・カルシウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "中性", "低張性", "高温泉"],
    sourceUrl: "https://www.nukabira-yumotokan.jp/Onsen.html"
  },
  "nukabira-nakamuraya": {
    name: "ナトリウム－塩化物・炭酸水素塩泉（大浴場）／単純温泉（露天風呂）",
    sourceUrl: "https://nukabira-nakamuraya.com/yoyaku-shitsu-onn.html",
    note: "施設の案内に従い浴槽ごとに掲載。"
  },
  "kokoro-no-sato": {
    name: "単純温泉",
    properties: ["源泉かけ流し", "中性", "低張性", "高温泉"],
    sourceUrl: "https://onsen-paradise.com/onsen/kokoro-no-sato",
    note: "センターハウスの大浴場・露天風呂。施設公式も源泉かけ流しと案内。"
  },
  "sankoso": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "自家源泉", "自然湧出", "中性", "低張性", "高温泉", "pH 7.4", "源泉温度 51.8℃"],
    sourceUrl: "https://onsen-paradise.com/onsen/sankoso"
  },
  "nukabira-youth": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "無色透明", "源泉温度 54℃"],
    sourceUrl: "https://nukabira-yh.com/info/",
    note: "夏季は温度調整のため約10%の加水があります。"
  },
  "morinofukurou": {
    sourceUrl: "https://morinofukurou.com/guide/bathroom/",
    note: "施設は貸切ひのき風呂を案内しています。温泉の利用は未確認です。"
  },
  "horoka-kanoya": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["複数の源泉", "中性", "低張性", "高温泉"],
    sourceUrl: "https://onsen-paradise.com/onsen/horoka-onsen-yumoto-shikanotani",
    note: "温泉分析値の掲載では内湯3種と露天風呂に使う4源泉が同じ泉質。内湯の通称はナトリウム泉・鉄鉱泉・カルシウム泉。"
  },
  "fusui": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "中性", "低張性", "高温泉"],
    sourceUrl: "https://www.shikaoi.net/contents/onsen/",
    note: "湖畔側の展望露天風呂は施設公式で源泉100%と案内。"
  },
  "kanno": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "自然湧出", "複数の源泉"],
    sourceUrl: "https://www.kanno-onsen.com/spa/",
    note: "13の源泉を11の湯船で使用。公式の浴槽別案内は同じ泉質名を掲載。"
  },
  "shikanoyu": {
    name: "ナトリウム－炭酸水素塩泉",
    properties: ["源泉100%", "野湯"],
    sourceUrl: "https://www.shikaoi.net/contents/onsen/",
    note: "渓流沿いの露天風呂。"
  },
  "kotan": {
    name: "ナトリウム－塩化物泉",
    properties: ["源泉かけ流し", "茶褐色"],
    sourceUrl: "https://www.visit-hokkaido.jp/spa/spot/detail_12178.html",
    note: "湖畔の源泉からパイプで引湯。源泉かけ流しはイベント公式の会場案内にも記載。"
  },
  "tomuraushi": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["源泉かけ流し", "自然湧出", "弱アルカリ性", "低張性", "高温泉", "pH 8.0以上", "源泉温度 約98℃"],
    sourceUrl: "https://www.tomuraushionsen.com/spa/",
    note: "熱交換器で冷却し、加水して湯温を調整。"
  },
  "kuttari": {
    name: "低張性・中性・高温泉",
    properties: ["運び湯", "中性", "低張性", "高温泉"],
    sourceUrl: "https://www.lakeinn.jp/hotsprings/",
    note: "公式温泉案内ではトムラウシ温泉の源泉を使用。"
  },
  "shintoku-ekimae": {
    name: "ナトリウム－塩化物・炭酸水素塩泉",
    properties: ["運び湯", "弱アルカリ性", "低張性", "高温泉"],
    sourceUrl: "https://www.shintoku-town.jp/kurashi-tetuduki/chouei-yokujou/",
    note: "トムラウシ温泉の運び湯。泉質はトムラウシ温泉 東大雪荘の公式案内に基づく。"
  },
  "wabi": {
    name: "単純鉄冷鉱泉",
    properties: ["自然湧出", "中性", "低張性", "冷鉱泉"],
    sourceUrl: "https://shintoku-wabi.co.jp/spa/"
  },
  "sora": {
    name: "アルカリ性単純温泉",
    properties: ["モール泉", "運び湯", "茶褐色", "とろみ", "アルカリ性"],
    sourceUrl: "https://tokachi-airportspasora.com/pages/onsen",
    note: "ふく井ホテルの運び湯。泉質は同ホテル公式案内に基づく。"
  },
  "sarabetsu": {
    name: "ナトリウム－塩化物冷鉱泉",
    properties: ["中性", "低張性", "冷鉱泉", "源泉温度 17.9℃"],
    sourceUrl: "https://www.sarabetsu.jp/file/contents/1867/20741/r61204tei_0101_syohannohoukoku.pdf#page=9",
    note: "施設管理資料に泉質と源泉温度を掲載。"
  },
  "bansei": {
    name: "ナトリウム－塩化物冷鉱泉",
    properties: ["茶褐色", "ヨウ素含有", "弱アルカリ性", "高張性", "冷鉱泉"],
    sourceUrl: "https://www.bansei-onsen.jp/aboutbansei",
    note: "ヨード泉とも呼ばれます。"
  },
  "satsunai-garden": {
    name: "単純温泉",
    properties: ["モール泉", "弱アルカリ性", "低張性", "高温泉", "pH 8.3", "源泉温度 42.0℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/1069667.html",
    note: "2023年の掲示分析書より。施設公式案内では天然モール温泉。浴槽によって循環あり。"
  },
  "naumann": {
    name: "アルカリ性単純温泉",
    properties: ["アルカリ性", "低張性", "低温泉", "pH 9.6"],
    sourceUrl: "https://hotel-arco.jp/spa/"
  },
  "meto": {
    name: "単純硫黄温泉",
    properties: ["源泉かけ流し", "自然湧出", "加水なし", "加温なし"],
    sourceUrl: "https://metouonsen.jp/abouts/",
    note: "熱交換器で源泉の温度を下げて浴槽に供給。"
  },
  "ginganoyu": {
    name: "ナトリウム－塩化物泉",
    properties: ["弱アルカリ性", "低張性", "高温泉", "pH 8.4", "源泉温度 52.8℃"],
    sourceUrl: "https://t2412.livedoor.blog/archives/19166629.html",
    note: "2018年の掲示分析書より。湯温調整のため加水。"
  },
  "rushin": {
    name: "単純硫黄温泉",
    properties: ["アルカリ性", "低張性", "低温泉", "pH 10.0"],
    sourceUrl: "https://tokachibare.jp/ebook/tokachi-kankoshigen/tokachi-kankoshigen.pdf#page=19",
    note: "pH 10.0は施設公式案内にも掲載。浦幌町移住サイトでは9.8。"
  }
};
