(function () {
  const onsenList = window.TOKACHI_ONSEN_DATA || [];

  const WEATHER_PRESETS = {
    cold: {
      temp: "-7.2°C",
      desc: "十勝晴れ・放射冷却中",
      advice: "放射冷却で一気に冷え込んでいる今夜は、保温力の高いモール泉で芯まで温めるのが正解よ。",
      tempBonus: 1
    },
    freeze: {
      temp: "-18.4°C",
      desc: "極寒・しばれ注意報レベル",
      advice: "マイナス18℃の極寒の夜。湯冷めしやすいから、源泉かけ流しの濃厚なとろみと熱湯でバリアを張っておきなさい。",
      tempBonus: 2
    },
    snow: {
      temp: "-3.5°C",
      desc: "湿ったドカ雪・雪かき警報",
      advice: "重たい雪の日の疲れは腰と肩に溜まるのよ。今夜はコスパ良くサッと温まれて、筋肉をほぐせる湯を最優先に選んだわ。",
      tempBonus: 1
    }
  };

  const state = {
    weatherKey: "cold",
    rxCount: 1,
    selectedId: "asahiyu",
    runnerUpIds: ["tanukinosato", "yuyukan"],
    lastPrompt: "とにかく一番トロトロで鮮度ガチ勢の、マニアックで渋いモール温泉に入りたい",
    reports: {},
    voted: new Set()
  };

  // 初期レポ数をコピー
  onsenList.forEach((o) => {
    state.reports[o.id] = { ...o.baseReports };
  });

  // DOM
  const moodInput = document.getElementById("moodInput");
  const submitBtn = document.getElementById("submitBtn");
  const micBtn = document.getElementById("micBtn");
  const mapPins = document.getElementById("mapPins");
  const thinkingBox = document.getElementById("thinkingBox");
  const thinkingStep = document.getElementById("thinkingStep");
  const rxCard = document.getElementById("rxCard");
  const weatherTemp = document.getElementById("weatherTemp");
  const weatherDesc = document.getElementById("weatherDesc");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2600);
  }

  // モックAIスコアリングエンジン（本番ではGemini API呼び出しに差し替え）
  function rankOnsen(promptText, weatherKey) {
    const text = (promptText || "").trim();
    const scored = onsenList.map((o) => {
      let score = 62;
      let matchedKeywords = [];

      o.keywords.forEach((kw) => {
        if (text.includes(kw)) {
          score += 11;
          matchedKeywords.push(kw);
        }
      });

      // エリア名や施設名の直接ヒット
      if (text.includes(o.name) || text.includes(o.area.split("・")[0])) {
        score += 18;
      }

      // 天気コンテキスト加点
      if (weatherKey === "freeze" && (o.meters.toromi >= 5 || o.meters.temp >= 5)) {
        score += 7;
      }
      if (weatherKey === "snow" && (o.keywords.includes("雪かき") || o.price.includes("500"))) {
        score += 6;
      }

      // 入力が空やヒットが少ない場合でも微妙な差をつける
      score += o.meters.mania * 1.4 + o.meters.toromi * 1.1;

      return {
        onsen: o,
        score: Math.min(99, Math.round(score)),
        matchedKeywords
      };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored;
  }

  function buildSommelierReason(onsen, promptText, weatherKey) {
    const weather = WEATHER_PRESETS[weatherKey];
    const shortInput = promptText
      ? `「${promptText.slice(0, 38)}${promptText.length > 38 ? "…" : ""}」という今の気分ね。`
      : "今夜のコンディションに合わせて選んだわ。";

    const highlightMap = {
      asahiyu: "シャワーまで源泉100%という鮮度の高さは、十勝の中でも別格。気泡を含んだ熱めのモール泉に浸かれば、余計なことを全部忘れられるはずよ。",
      himawari: "白樺の香りが立つフィンランドサウナと、日高山脈の伏流水水風呂の組み合わせは強制リセット力No.1。頭の中のノイズを3セットで綺麗に洗い流してきて。",
      tanukinosato: "マンションの半地下という知る人ぞ知る佇まいと、pH8.9のウーロン茶色の強とろみ泉。人混みを避けて静かに湯と向き合いたい夜にぴったりね。",
      roma: "昭和51年から続くレトロな空気感と、地下1,200mからの100%源泉。湯上がりにそのまま館内食堂でラーメンをすする瞬間まで含めて、完全復活のフルコースよ。",
      suikoen: "500円前後で露天・寝湯・サウナ・電気風呂まで揃う使い勝手は十勝随一。気負わずサッと入って、帰り道にインデアンへ寄る日常の幸せが一番沁みるわ。",
      konan: "朝6時から源泉100%かけ流しとセルフロウリュに入れる贅沢さは、帯広ならではの特権。熱めの湯で体を起こして、十勝晴れの空へ飛び出してみて。",
      yayoinoyu: "塩化物泉の「熱の湯」だから、湯上がりのポカポカ持続力が段違い。洞窟風呂や壺風呂を巡りながら、自分のペースでのんびり温まるのがおすすめよ。",
      hokkaidohotel: "モール温泉をサウナ石にかける名物「モーリュ」は、ここだけの特別な体験。帯広の街中とは思えない森の静けさの中で、今日は自分を甘やかしていい夜ね。",
      hounomai: "音更・木野エリアで銭湯価格の源泉かけ流し＋オートロウリュは反則級のコスパ。十勝川を渡らずにすぐ帰って布団へ潜り込める導線も完璧よ。",
      tokachigawa: "植物性モール温泉の発祥地で浴びる濃厚な琥珀の湯と、十勝川の開放感。いつもの日常から少しだけ距離を置きたい夜に、これ以上の処方はないわ。",
      yuyukan: "植物繊維が沈殿するほど濃厚なモール泉は、肌を包み込むとろみが桁違い。23:30まで開いているから、夜の遅い時間でも焦らず浸かれるのが嬉しいわね。",
      hananoyu: "十勝平野を一望する露天と低温オンドルで、時間を忘れて溶けられる場所。タオルも館内着も揃っているから、手ぶらでダラダラしに行くのが一番の贅沢よ。"
    };

    return `${shortInput}${weather.advice} そこで今夜処方するのが『${onsen.name}』。${highlightMap[onsen.id] || ""}`;
  }

  // マップのピン描画
  function renderMapPins() {
    mapPins.innerHTML = "";
    onsenList.forEach((o) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "onsen-pin";
      if (o.id === state.selectedId) btn.classList.add("is-selected");
      else if (state.runnerUpIds.includes(o.id)) btn.classList.add("is-runnerup");

      btn.style.left = `${o.coords.x}%`;
      btn.style.top = `${o.coords.y}%`;
      btn.setAttribute("aria-label", `${o.name}（${o.area}）を選択`);

      btn.innerHTML = `
        <span class="steam-wrap" aria-hidden="true">
          <span class="steam-wisp"></span>
          <span class="steam-wisp"></span>
          <span class="steam-wisp"></span>
        </span>
        <span class="onsen-pin__dot"></span>
        <span class="onsen-pin__name">${o.name.replace(/天然温泉|オベリベリ温泉|森のスパリゾート|十勝幕別温泉|幕別温泉パークホテル/g, "").trim() || o.name}</span>
      `;

      btn.addEventListener("click", () => {
        selectOnsenDirectly(o.id);
      });

      mapPins.appendChild(btn);
    });
  }

  // 処方箋カード描画
  function renderPrescription(onsen, matchScore, runnerUps) {
    document.getElementById("rxKicker").textContent =
      `TONIGHT'S PRESCRIPTION #${String(state.rxCount).padStart(3, "0")} ・ ${WEATHER_PRESETS[state.weatherKey].temp}`;
    document.getElementById("rxName").textContent = onsen.name;
    document.getElementById("rxMeta").textContent = `${onsen.area} ／ ${onsen.price} ／ ${onsen.hours}`;
    document.getElementById("rxScore").textContent = `${matchScore}%`;

    // タグ
    const tagsEl = document.getElementById("rxTags");
    tagsEl.innerHTML = onsen.tags.map((t) => `<span class="rx-tag">#${t}</span>`).join("");

    // メーター
    const meterConfig = [
      { label: "とろみ度", val: onsen.meters.toromi },
      { label: "湯温・熱さ", val: onsen.meters.temp },
      { label: "サウナ本気度", val: onsen.meters.sauna },
      { label: "地元マニア度", val: onsen.meters.mania }
    ];
    document.getElementById("rxMeters").innerHTML = meterConfig
      .map(
        (m) => `
        <div class="meter">
          <div class="meter__label">
            <span>${m.label}</span>
            <span class="meter__val">${m.val} / 5</span>
          </div>
          <div class="meter__bar">
            <div class="meter__fill" style="width: ${m.val * 20}%"></div>
          </div>
        </div>
      `
      )
      .join("");

    // ソムリエ推薦理由＆マニア豆知識
    document.getElementById("rxReason").textContent = buildSommelierReason(
      onsen,
      state.lastPrompt,
      state.weatherKey
    );
    document.getElementById("rxManiac").innerHTML =
      `<strong>十勝ガチ勢メモ：</strong>${onsen.maniacFact}`;

    // ルーティン
    document.getElementById("rxRoutine").innerHTML = onsen.routine
      .map(
        (step, idx) => `
        <li>
          <span class="routine-no">${idx + 1}</span>
          <span>${step}</span>
        </li>
      `
      )
      .join("");

    // コンボ
    document.getElementById("rxCombo").textContent = onsen.afterCombo;

    // 湯レポボタン
    renderRepoButtons(onsen.id);

    // 次点2湯
    const runnerupGrid = document.getElementById("runnerupGrid");
    runnerupGrid.innerHTML = "";
    runnerUps.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "runnerup-btn";
      btn.innerHTML = `
        <div class="runnerup-btn__top">
          <span>${item.onsen.name}</span>
          <span class="runnerup-btn__area">${item.score}%</span>
        </div>
        <div class="runnerup-btn__sub">${item.onsen.area}・${item.onsen.tags.slice(0, 2).join(" / ")}</div>
      `;
      btn.addEventListener("click", () => selectOnsenDirectly(item.onsen.id));
      runnerupGrid.appendChild(btn);
    });
  }

  function renderRepoButtons(onsenId) {
    const repo = state.reports[onsenId];
    const items = [
      { key: "torotoro", label: "お湯トロトロ" },
      { key: "quiet", label: "今すいてる" },
      { key: "coldWater", label: "水風呂キンキン" }
    ];
    const wrap = document.getElementById("repoBtns");
    wrap.innerHTML = "";

    items.forEach((it) => {
      const voteKey = `${onsenId}:${it.key}`;
      const voted = state.voted.has(voteKey);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `repo-btn ${voted ? "is-voted" : ""}`;
      btn.textContent = `${it.label} (${repo[it.key]})`;
      btn.addEventListener("click", () => {
        if (state.voted.has(voteKey)) {
          showToast("この施設の湯レポは送信済みです");
          return;
        }
        state.voted.add(voteKey);
        repo[it.key] += 1;
        renderRepoButtons(onsenId);
        showToast(`「${it.label}」を湯気マップに反映しました`);
      });
      wrap.appendChild(btn);
    });
  }

  function selectOnsenDirectly(onsenId) {
    const target = onsenList.find((o) => o.id === onsenId);
    if (!target) return;
    const others = onsenList
      .filter((o) => o.id !== onsenId)
      .slice(0, 2)
      .map((o, i) => ({ onsen: o, score: 89 - i * 4 }));

    state.selectedId = target.id;
    state.runnerUpIds = others.map((x) => x.onsen.id);
    renderMapPins();
    renderPrescription(target, 96, others);
    showToast(`『${target.name}』の処方箋を表示しました`);
  }

  // AI解析風アニメーション付きで処方実行
  async function runPrescription(promptText) {
    const text = (promptText || "").trim() || "今夜の十勝の気温にぴったりなモール温泉を教えて";
    state.lastPrompt = text;
    state.rxCount += 1;

    submitBtn.disabled = true;
    rxCard.classList.add("is-hidden");
    thinkingBox.classList.add("is-visible");

    const weather = WEATHER_PRESETS[state.weatherKey];
    const steps = [
      `帯広・音更の気象データ（${weather.temp} / ${weather.desc}）を取得中…`,
      "十勝厳選12湯の泉質・とろみ度・営業時間を照合中…",
      "今夜のベスト入浴ルーティンと湯上がりコンボを生成中…"
    ];

    for (const s of steps) {
      thinkingStep.textContent = s;
      await new Promise((r) => setTimeout(r, 380));
    }

    const ranked = rankOnsen(text, state.weatherKey);
    const top = ranked[0];
    const runnerUps = ranked.slice(1, 3);

    state.selectedId = top.onsen.id;
    state.runnerUpIds = runnerUps.map((r) => r.onsen.id);

    thinkingBox.classList.remove("is-visible");
    rxCard.classList.remove("is-hidden");
    submitBtn.disabled = false;

    renderMapPins();
    renderPrescription(top.onsen, top.score, runnerUps);
  }

  // イベント登録
  submitBtn.addEventListener("click", () => runPrescription(moodInput.value));

  moodInput.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      runPrescription(moodInput.value);
    }
  });

  // プリセットチップ
  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const text = chip.dataset.preset || "";
      moodInput.value = text;
      runPrescription(text);
    });
  });

  // 天気モード切替
  document.querySelectorAll(".weather-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.weather;
      if (!WEATHER_PRESETS[key]) return;
      state.weatherKey = key;
      document.querySelectorAll(".weather-mode-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      weatherTemp.textContent = WEATHER_PRESETS[key].temp;
      weatherDesc.textContent = WEATHER_PRESETS[key].desc;
      runPrescription(moodInput.value || state.lastPrompt);
    });
  });

  // 音声入力（Web Speech API 対応時は実音声、非対応時はデモ音声入力）
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  micBtn.addEventListener("click", () => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "ja-JP";
      recognition.interimResults = false;
      micBtn.classList.add("is-listening");
      micBtn.textContent = "聞き取り中…";

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        moodInput.value = transcript;
        micBtn.classList.remove("is-listening");
        micBtn.textContent = "音声で話す";
        runPrescription(transcript);
      };
      recognition.onerror = () => {
        micBtn.classList.remove("is-listening");
        micBtn.textContent = "音声で話す";
        showToast("音声認識できなかったため、テキストで入力してください");
      };
      recognition.onend = () => {
        micBtn.classList.remove("is-listening");
        micBtn.textContent = "音声で話す";
      };
      recognition.start();
    } else {
      // デモ用フォールバック
      const demoVoice = "朝から雪かきして腰がバキバキ。熱めのお湯でサクッと温まってインデアン寄りたい";
      moodInput.value = demoVoice;
      showToast("音声入力デモをセットしました");
      runPrescription(demoVoice);
    }
  });

  // 初期描画
  const initialRanked = rankOnsen(state.lastPrompt, state.weatherKey);
  state.selectedId = initialRanked[0].onsen.id;
  state.runnerUpIds = initialRanked.slice(1, 3).map((r) => r.onsen.id);
  renderMapPins();
  renderPrescription(initialRanked[0].onsen, initialRanked[0].score, initialRanked.slice(1, 3));
})();
