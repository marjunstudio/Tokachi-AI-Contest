import type { Onsen } from "../types/onsen";

// Use the facility or operator's page when the listing source is a separate reference.
const websites: Readonly<Partial<Record<string, string>>> = {
  himawari: "https://himawari-morinosato.com/",
  tanukinosato: "https://puramufi-rudo-co.jp/spa/",
  suikoen: "https://oberiberionsen-suikouen.com/",
  yayoinoyu: "https://yayoinoyu.com/",
  hokkaidohotel: "https://www.hokkaidohotel.co.jp/",
  hounomai: "https://www.hounomai.com/",
  yuyukan: "https://www.makubetsu.co.jp/",
  "superhotel-obihiro": "https://www.superhotel.co.jp/s_hotels/obihiro/",
  fukui: "https://www.fukuihotel.co.jp/",
  gardens: "https://www.gardenshotel.jp/",
  cabin: "https://cabin.kenhotels.com/obihiro/",
  "routeinn-obihiro": "https://www.route-inn.co.jp/hotel_list/hokkaido/index_hotel_id_68/",
  midorigaoka: "https://mid.c.ooco.jp/",
  "dormy-obihiro": "https://dormy-hotels.com/dormyinn/hotels/obihiro/",
  tokachigawa: "https://tokachigawa.jp/",
  "tokachigawa-first": "https://www.daiichihotel.com/",
  sasai: "https://www.sasaihotel.com/",
  kangetsuen: "https://www.kangetsuen.com/",
  "tetora-tokachigawa": "https://tokachigawa.e-tetora.com/",
  denen: "https://tokachidenen.com/",
  marumigaoka: "https://bd8p1.hp.peraichi.com/marumigaokaonsenhotel/",
  "shihoro-ryokufu": "https://www.shihoro-spa.co.jp/",
  nukabirakan: "https://www.nukabirakan.com/",
  "nukabira-hotel": "https://nukabira-onsenhotel.com/",
  "nukabira-yumotokan": "https://www.nukabira-yumotokan.jp/",
  "nukabira-nakamuraya": "https://nukabira-nakamuraya.com/",
  sankoso: "https://www.sankosou.net/",
  "nukabira-youth": "https://nukabira-yh.com/",
  morinofukurou: "https://morinofukurou.com/",
  kanno: "https://www.tokachino.site/",
  tomuraushi: "https://www.tomuraushionsen.com/",
  kuttari: "https://www.lakeinn.jp/",
  wabi: "https://shintoku-wabi.co.jp/",
  sora: "https://tokachi-airportspasora.com/",
  bansei: "https://www.bansei-onsen.jp/",
  "satsunai-garden": "https://satsunai-g-onsen.sakura.ne.jp/",
  naumann: "https://hotel-arco.jp/",
  meto: "https://metouonsen.jp/"
};

const informationPages: Readonly<Partial<Record<string, string>>> = {
  asahiyu: "https://obikan.jp/nighttime/onsenkyo/asahi/",
  roma: "https://obikan.jp/nighttime/onsenkyo/ro-ma/",
  konan: "https://obikan.jp/nighttime/onsenkyo/kounan/",
  boston: "https://obikan.jp/post_spot/1345/",
  tomonoyu: "https://www.kita-no-sento.com/sento/1103-2/",
  jiyugaoka: "https://www.kita-no-sento.com/sento/1110-2/",
  shirakaba: "https://obikan.jp/nighttime/onsenkyo/shirakaba/",
  daiheigen: "https://tokachibare.jp/post_spot/post_spot-3818/",
  "fuji-tokachigawa": "https://tokachigawa.jp/sp_detail.php?id=24",
  "hanac-footbath": "https://www.sukusuku-otofuke.jp/park/1608/",
  "horoka-kanoya": "https://kamishihoronavi.jp/single_spot/single_spot-554/"
};

export function getOnsenWebsite(onsen: Onsen) {
  const informationUrl = informationPages[onsen.id];
  return informationUrl
    ? { url: informationUrl, label: "施設の案内ページを開く" }
    : { url: websites[onsen.id] ?? onsen.sourceUrl, label: "施設のホームページを開く" };
}
