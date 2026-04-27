const els = {
  sourceText: document.querySelector("#sourceText"),
  textStats: document.querySelector("#textStats"),
  readButton: document.querySelector("#readButton"),
  sampleButton: document.querySelector("#sampleButton"),
  reader: document.querySelector("#reader"),
  prefetchButton: document.querySelector("#prefetchButton"),
  translateButton: document.querySelector("#translateButton"),
  translationPanel: document.querySelector("#translationPanel"),
  translationText: document.querySelector("#translationText"),
  closeTranslation: document.querySelector("#closeTranslation"),
  popover: document.querySelector("#wordPopover"),
  selectionTranslateButton: document.querySelector("#selectionTranslateButton"),
  selectionPopover: document.querySelector("#selectionPopover"),
  selectionSource: document.querySelector("#selectionSource"),
  selectionResult: document.querySelector("#selectionResult"),
  closeSelection: document.querySelector("#closeSelection"),
  popWord: document.querySelector("#popWord"),
  pronunciation: document.querySelector("#pronunciation"),
  definition: document.querySelector("#definition"),
  morphology: document.querySelector("#morphology"),
  speakButton: document.querySelector("#speakButton"),
  addWordButton: document.querySelector("#addWordButton"),
  drawer: document.querySelector("#drawer"),
  drawerButton: document.querySelector("#drawerButton"),
  edgeHandle: document.querySelector("#edgeHandle"),
  closeDrawer: document.querySelector("#closeDrawer"),
  scrim: document.querySelector("#scrim"),
  vocabList: document.querySelector("#vocabList"),
  vocabCount: document.querySelector("#vocabCount"),
  drawerSubtitle: document.querySelector("#drawerSubtitle"),
  printButton: document.querySelector("#printButton"),
  clearButton: document.querySelector("#clearButton"),
  configButton: document.querySelector("#configButton"),
  settingsDialog: document.querySelector("#settingsDialog"),
  apiEndpoint: document.querySelector("#apiEndpoint"),
  apiKey: document.querySelector("#apiKey"),
  apiModel: document.querySelector("#apiModel"),
  saveSettings: document.querySelector("#saveSettings"),
  dictionaryFile: document.querySelector("#dictionaryFile"),
  dictionaryStatus: document.querySelector("#dictionaryStatus"),
  downloadTemplate: document.querySelector("#downloadTemplate"),
  clearDictionary: document.querySelector("#clearDictionary"),
  printTemplate: document.querySelector("#printTemplate"),
};

const STORAGE_KEYS = {
  vocab: "immersive-reader:vocab",
  settings: "immersive-reader:settings",
  wordCache: "immersive-reader:word-cache",
  userDictionary: "immersive-reader:user-dictionary",
};

const sampleText = `Language learning becomes easier when attention is calm. Instead of translating every sentence mechanically, an immersive reader helps you notice patterns, repeat useful words, and build confidence through context. Curiosity is the quiet engine behind durable memory.`;

const dictionary = {
  boredom: { definition: "无聊；厌倦；乏味感", phonetic: "/ˈbɔːrdəm/", morphology: [["词根", "bore：使厌烦；令人无聊"], ["后缀", "-dom：状态、领域"], ["记忆", "bored 的名词形式，表示无聊这种状态"]] },
  attention: { definition: "注意力；关注", phonetic: "/əˈtenʃən/", morphology: [["前缀", "at-：朝向"], ["词根", "tend/tens：伸展，引申为专注"], ["后缀", "-ion：名词后缀"]] },
  calm: { definition: "平静的；镇定的", phonetic: "/kɑːm/", morphology: [["词根", "calm：安静、平稳"], ["用法", "keep calm 保持冷静"]] },
  mechanically: { definition: "机械地；不加思考地", phonetic: "/məˈkænɪkli/", morphology: [["词根", "mechan：机器"], ["后缀", "-al：形容词后缀；-ly：副词后缀"]] },
  immersive: { definition: "沉浸式的", phonetic: "/ɪˈmɜːrsɪv/", morphology: [["前缀", "im-：进入"], ["词根", "mers：沉入"], ["后缀", "-ive：具有...性质的"]] },
  patterns: { definition: "模式；规律；图案", phonetic: "/ˈpætərnz/", morphology: [["词根", "pattern：模式"], ["后缀", "-s：复数形式"]] },
  confidence: { definition: "信心；信任", phonetic: "/ˈkɑːnfɪdəns/", morphology: [["前缀", "con-：共同、加强"], ["词根", "fid：相信"], ["后缀", "-ence：名词后缀"]] },
  context: { definition: "上下文；语境", phonetic: "/ˈkɑːntekst/", morphology: [["前缀", "con-：共同"], ["词根", "text：编织、文本"], ["含义", "共同编织出的语境"]] },
  curiosity: { definition: "好奇心", phonetic: "/ˌkjʊriˈɑːsəti/", morphology: [["词根", "cur：关心、留意"], ["后缀", "-osity：名词后缀"]] },
  durable: { definition: "持久的；耐用的", phonetic: "/ˈdʊrəbəl/", morphology: [["词根", "dur：持续"], ["后缀", "-able：能够...的"]] },
  memory: { definition: "记忆；记忆力", phonetic: "/ˈmeməri/", morphology: [["词根", "memor：记住"], ["后缀", "-y：名词后缀"]] },
};

const fallbackDefinitions = [
  ["前缀", "未识别到固定前缀"],
  ["词根", "建议结合语境记忆该词"],
  ["后缀", "可观察词尾判断词性"],
];

let currentWord = null;
let activeToken = null;
let vocab = loadJSON(STORAGE_KEYS.vocab, []);
let settings = loadJSON(STORAGE_KEYS.settings, {
  endpoint: "/api/chat",
  key: "",
  model: "doubao-seed-1-6-flash-250828",
});
let wordCache = loadJSON(STORAGE_KEYS.wordCache, {});
let userDictionary = loadJSON(STORAGE_KEYS.userDictionary, {});
const pendingWordLookups = new Map();
let selectedReaderText = "";
let selectedReaderRect = null;

init();

function init() {
  els.apiEndpoint.value = settings.endpoint || "";
  els.apiKey.value = settings.key || "";
  els.apiModel.value = settings.model || "";
  els.sourceText.addEventListener("input", updateStats);
  els.sampleButton.addEventListener("click", loadSample);
  els.readButton.addEventListener("click", renderReader);
  els.prefetchButton.addEventListener("click", () => prefetchUnknownWords({ manual: true }));
  els.translateButton.addEventListener("click", translateArticle);
  els.closeTranslation.addEventListener("click", () => (els.translationPanel.hidden = true));
  els.selectionTranslateButton.addEventListener("click", translateSelection);
  els.closeSelection.addEventListener("click", hideSelectionUI);
  els.speakButton.addEventListener("click", () => speak(currentWord));
  els.addWordButton.addEventListener("click", saveCurrentWord);
  els.drawerButton.addEventListener("click", openDrawer);
  els.edgeHandle.addEventListener("click", openDrawer);
  els.closeDrawer.addEventListener("click", closeDrawer);
  els.scrim.addEventListener("click", closeDrawer);
  els.printButton.addEventListener("click", printVocab);
  els.clearButton.addEventListener("click", clearVocab);
  els.configButton.addEventListener("click", () => els.settingsDialog.showModal());
  els.saveSettings.addEventListener("click", saveSettings);
  els.dictionaryFile.addEventListener("change", importDictionary);
  els.downloadTemplate.addEventListener("click", downloadDictionaryTemplate);
  els.clearDictionary.addEventListener("click", clearUserDictionary);
  document.addEventListener("pointerdown", closePopoverFromOutside);
  document.addEventListener("selectionchange", scheduleSelectionToolbar);
  document.addEventListener("pointerup", scheduleSelectionToolbar);
  document.addEventListener("keydown", handleKeys);
  document.addEventListener("touchstart", rememberTouchStart, { passive: true });
  document.addEventListener("touchend", handleEdgeSwipe, { passive: true });
  renderVocab();
  renderDictionaryStatus();
  updateStats();
  registerServiceWorker();
}

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function updateStats() {
  const words = getWords(els.sourceText.value).length;
  els.textStats.textContent = `${words} words`;
}

function loadSample() {
  els.sourceText.value = sampleText;
  updateStats();
  renderReader();
}

function renderReader() {
  const text = els.sourceText.value.trim();
  hidePopover();
  els.translationPanel.hidden = true;
  if (!text) {
    els.reader.innerHTML = `<div class="empty-state"><span>Read</span><p>英文原文会在这里被拆成可点击的单词。</p></div>`;
    return;
  }

  els.reader.replaceChildren(...tokenize(text).map(createTokenNode));
  window.setTimeout(() => prefetchUnknownWords({ manual: false }), 450);
}

function tokenize(text) {
  return text.match(/[A-Za-z]+(?:['-][A-Za-z]+)?|\d+|[^\w\s]|\s+/g) || [];
}

function getWords(text) {
  return text.match(/[A-Za-z]+(?:['-][A-Za-z]+)?/g) || [];
}

function createTokenNode(token) {
  if (/^[A-Za-z]+(?:['-][A-Za-z]+)?$/.test(token)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "token word";
    button.textContent = token;
    button.addEventListener("click", event => showWord(event, token));
    return button;
  }
  return document.createTextNode(token);
}

function normalizeWord(word) {
  return String(word).toLowerCase().trim().replace(/^'+|'+$/g, "");
}

function getWordInfo(word) {
  const normalized = normalizeWord(word);
  const userMatch = findDictionaryMatch(normalized, userDictionary);
  if (userMatch) return { word: normalized, source: "user", ...userMatch.value };

  const localMatch = findDictionaryMatch(normalized, dictionary);
  if (localMatch) return { word: normalized, source: "local", ...localMatch.value };

  const cached = wordCache[normalized];
  if (cached) return { word: normalized, source: "cache", ...cached };

  return {
    word: normalized,
    source: "fallback",
    phonetic: guessPhonetic(normalized),
    definition: hasAISettings()
      ? "正在查询精准释义..."
      : "暂无本地精确释义。请在右上角设置里填入 AI 接口，即可自动查询并缓存释义。",
    morphology: guessMorphology(normalized),
  };
}

function findDictionaryMatch(word, source) {
  const candidates = getLookupCandidates(word);
  const key = candidates.find(candidate => source[candidate]);
  return key ? { key, value: source[key] } : null;
}

function getLookupCandidates(word) {
  const candidates = new Set([word]);

  if (word.endsWith("'s")) candidates.add(word.slice(0, -2));
  if (word.endsWith("ies") && word.length > 4) candidates.add(`${word.slice(0, -3)}y`);
  if (word.endsWith("es") && word.length > 4) candidates.add(word.slice(0, -2));
  if (word.endsWith("s") && word.length > 3) candidates.add(word.slice(0, -1));
  if (word.endsWith("ied") && word.length > 5) candidates.add(`${word.slice(0, -3)}y`);
  if (word.endsWith("ed") && word.length > 4) {
    candidates.add(word.slice(0, -2));
    candidates.add(word.slice(0, -1));
  }
  if (word.endsWith("ing") && word.length > 5) {
    candidates.add(word.slice(0, -3));
    candidates.add(`${word.slice(0, -3)}e`);
  }
  if (word.endsWith("ly") && word.length > 4) {
    const base = word.slice(0, -2);
    candidates.add(base);
    candidates.add(`${base}l`);
    if (base.endsWith("i")) candidates.add(`${base.slice(0, -1)}y`);
  }

  return [...candidates];
}

async function importDictionary(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = file.name.toLowerCase().endsWith(".csv")
      ? parseDictionaryCSV(text)
      : parseDictionaryJSON(text);

    userDictionary = { ...userDictionary, ...imported };
    saveJSON(STORAGE_KEYS.userDictionary, userDictionary);
    renderDictionaryStatus();
    alert(`已导入 ${Object.keys(imported).length} 个词条。`);
  } catch (error) {
    alert(`词库导入失败：${error.message}`);
  } finally {
    event.target.value = "";
  }
}

function parseDictionaryJSON(text) {
  const raw = JSON.parse(text);
  const entries = Array.isArray(raw)
    ? raw
    : Object.entries(raw).map(([word, value]) => ({ word, ...value }));
  return normalizeDictionaryEntries(entries);
}

function parseDictionaryCSV(text) {
  const rows = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map(row => row.trim())
    .filter(Boolean)
    .map(parseCSVRow);

  const [header, ...body] = rows;
  if (!header || !body.length) throw new Error("CSV 至少需要表头和一行词条");

  const keys = header.map(key => key.trim().toLowerCase());
  const entries = body.map(cells => {
    const record = {};
    keys.forEach((key, index) => {
      record[key] = cells[index] || "";
    });
    return {
      word: pickField(record, ["word", "vocab", "vocabulary", "term", "english", "en", "单词", "英文", "词汇"]),
      definition: pickField(record, ["definition", "meaning", "translation", "chinese", "cn", "释义", "中文", "意思", "翻译"]),
      phonetic: pickField(record, ["phonetic", "pronunciation", "ipa", "音标", "发音"]),
      prefix: pickField(record, ["prefix", "前缀"]),
      root: pickField(record, ["root", "stem", "词根", "词干"]),
      suffix: pickField(record, ["suffix", "后缀"]),
      note: pickField(record, ["note", "memory", "usage", "example", "备注", "记忆", "用法", "例句"]),
    };
  });

  return normalizeDictionaryEntries(entries);
}

function pickField(record, names) {
  const lowerNames = names.map(name => name.toLowerCase());
  const key = Object.keys(record).find(item => lowerNames.includes(item.trim().toLowerCase()));
  return key ? record[key] : "";
}

function parseCSVRow(row) {
  const cells = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < row.length; index += 1) {
    const char = row[index];
    const next = row[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell.trim());
  return cells;
}

function normalizeDictionaryEntries(entries) {
  const result = {};

  entries.forEach(entry => {
    const word = normalizeWord(entry.word || "");
    if (!word) return;
    const translationText = getTranslationText(entry);
    const phraseRows = getPhraseRows(entry);

    const morphology = Array.isArray(entry.morphology)
      ? entry.morphology
      : [
          entry.prefix ? ["前缀", entry.prefix] : null,
          entry.root ? ["词根", entry.root] : null,
          entry.suffix ? ["后缀", entry.suffix] : null,
          entry.note ? ["记忆", entry.note] : null,
          ...phraseRows,
        ].filter(Boolean);

    result[word] = normalizeWordDefinition({
      definition: entry.definition || entry.meaning || entry.translation || translationText || "暂无释义",
      phonetic: entry.phonetic || entry.pronunciation || "",
      morphology,
    });
  });

  if (!Object.keys(result).length) throw new Error("没有识别到有效词条");
  return result;
}

function getTranslationText(entry) {
  if (!Array.isArray(entry.translations)) return "";
  return entry.translations
    .map(item => {
      const type = item.type ? `${item.type}. ` : "";
      return `${type}${item.translation || ""}`.trim();
    })
    .filter(Boolean)
    .join("；");
}

function getPhraseRows(entry) {
  if (!Array.isArray(entry.phrases)) return [];
  return entry.phrases
    .slice(0, 3)
    .map(item => ["用法", `${item.phrase || ""}：${item.translation || ""}`.trim()])
    .filter(([, value]) => value && value !== "：");
}

function renderDictionaryStatus() {
  const count = Object.keys(userDictionary).length;
  els.dictionaryStatus.textContent = count
    ? `已导入 ${count} 个自定义词条，查词时优先使用`
    : "未导入自定义词库";
}

function clearUserDictionary() {
  const count = Object.keys(userDictionary).length;
  if (!count) return;
  if (!confirm("移除已导入的自定义词库？")) return;
  userDictionary = {};
  saveJSON(STORAGE_KEYS.userDictionary, userDictionary);
  renderDictionaryStatus();
}

function downloadDictionaryTemplate() {
  const csv = [
    "word,definition,phonetic,prefix,root,suffix,note",
    "boredom,无聊；厌倦；乏味感,/ˈbɔːrdəm/,,bore：使厌烦,-dom：状态,bored 的名词形式",
    "paradoxically,矛盾地；看似相反地,/ˌpærəˈdɑːksɪkli/,para-：相反,dox：观点,-ly：副词后缀,用于描述表面矛盾但实际成立的情况",
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dictionary-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function guessPhonetic(word) {
  if (word.endsWith("tion")) return "/...ʃən/";
  if (word.endsWith("able")) return "/...əbəl/";
  if (word.endsWith("ing")) return "/...ɪŋ/";
  return "/美音可用浏览器 TTS 播放/";
}

function guessMorphology(word) {
  const rows = [];
  const prefixes = ["un", "re", "pre", "dis", "inter", "trans", "sub", "im", "in", "non"];
  const suffixes = ["tion", "sion", "ment", "ness", "able", "ible", "ive", "ly", "ing", "ed"];
  const prefix = prefixes.find(item => word.startsWith(item) && word.length > item.length + 3);
  const suffix = suffixes.find(item => word.endsWith(item) && word.length > item.length + 3);
  if (prefix) rows.push(["前缀", `${prefix}-：常见构词前缀`]);
  rows.push(["词根", prefix || suffix ? word.replace(prefix || "", "").replace(suffix || "", "") || word : "结合语境识别核心含义"]);
  if (suffix) rows.push(["后缀", `-${suffix}：常见词性/构词后缀`]);
  return rows.length ? rows : fallbackDefinitions;
}

function showWord(event, token) {
  event.stopPropagation();
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed && selection.toString().trim().length > 1) {
    scheduleSelectionToolbar();
    return;
  }
  if (activeToken) activeToken.classList.remove("active");
  activeToken = event.currentTarget;
  activeToken.classList.add("active");
  currentWord = getWordInfo(token);

  renderWordInfo(token, currentWord);

  const saved = vocab.some(item => item.word === currentWord.word);
  els.addWordButton.classList.toggle("saved", saved);
  els.addWordButton.textContent = saved ? "✓" : "＋";

  positionPopover(activeToken);
  els.popover.hidden = false;

  if (currentWord.source === "fallback" && hasAISettings()) {
    lookupWordWithAI(token, currentWord.word);
  }
}

function renderWordInfo(displayWord, wordInfo) {
  els.popWord.textContent = displayWord;
  els.pronunciation.textContent = wordInfo.phonetic;
  els.definition.textContent = wordInfo.definition;
  els.morphology.replaceChildren(...wordInfo.morphology.map(([label, value]) => {
    const row = document.createElement("div");
    row.className = "morph-row";
    row.innerHTML = `<strong>${label}</strong><span>${value}</span>`;
    return row;
  }));
}

async function lookupWordWithAI(displayWord, normalizedWord) {
  try {
    const result = await getOrCreateWordLookup(normalizedWord);
    if (!result) throw new Error("empty result");

    wordCache[normalizedWord] = result;
    saveJSON(STORAGE_KEYS.wordCache, wordCache);

    if (!currentWord || currentWord.word !== normalizedWord || els.popover.hidden) return;
    currentWord = { word: normalizedWord, source: "ai", ...result };
    renderWordInfo(displayWord, currentWord);

    const savedIndex = vocab.findIndex(item => item.word === normalizedWord);
    if (savedIndex >= 0) {
      vocab[savedIndex] = { ...vocab[savedIndex], ...currentWord };
      saveJSON(STORAGE_KEYS.vocab, vocab);
      renderVocab();
    }
  } catch {
    if (!currentWord || currentWord.word !== normalizedWord || els.popover.hidden) return;
    els.definition.textContent = "未能查询到释义。请检查 API 设置、模型名、本地代理或网络连接。";
  }
}

function getOrCreateWordLookup(word) {
  if (!pendingWordLookups.has(word)) {
    pendingWordLookups.set(
      word,
      requestWordDefinition(word).finally(() => pendingWordLookups.delete(word))
    );
  }
  return pendingWordLookups.get(word);
}

async function requestWordDefinition(word) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (settings.key) headers.Authorization = `Bearer ${settings.key}`;

  const response = await fetch(settings.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: settings.model,
      messages: [
        {
          role: "system",
          content: "只返回紧凑 JSON：{\"definition\":\"中文释义，20字内\",\"phonetic\":\"美式音标\",\"morphology\":[[\"词根\",\"说明\"],[\"后缀\",\"说明\"]]}。不要 Markdown。",
        },
        {
          role: "user",
          content: word,
        },
      ],
      temperature: 0.1,
      max_tokens: 160,
    }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("No content");

  const parsed = JSON.parse(content.replace(/^```json\s*|\s*```$/g, ""));
  return normalizeWordDefinition(parsed);
}

async function prefetchUnknownWords({ manual }) {
  if (!hasAISettings()) return;
  const words = [...new Set(getWords(els.sourceText.value).map(normalizeWord))]
    .filter(word => word.length > 2)
    .filter(word => !findDictionaryMatch(word, userDictionary))
    .filter(word => !findDictionaryMatch(word, dictionary))
    .filter(word => !wordCache[word])
    .slice(0, manual ? 16 : 6);

  if (!words.length) {
    if (manual) alert("当前文本里的未知词已经有本地释义或缓存了。");
    return;
  }

  if (manual) {
    els.prefetchButton.disabled = true;
    els.prefetchButton.textContent = `预查 ${words.length} 个`;
  }

  let completed = 0;
  await Promise.allSettled(
    words.map(async word => {
      const result = await getOrCreateWordLookup(word);
      wordCache[word] = result;
      completed += 1;
      if (manual) els.prefetchButton.textContent = `已查 ${completed}/${words.length}`;
    })
  );
  saveJSON(STORAGE_KEYS.wordCache, wordCache);

  if (manual) {
    els.prefetchButton.disabled = false;
    els.prefetchButton.textContent = "预查生词";
  }
}

function normalizeWordDefinition(value) {
  const morphology = Array.isArray(value.morphology)
    ? value.morphology
        .filter(item => Array.isArray(item) && item.length >= 2)
        .map(item => [String(item[0]).slice(0, 8), String(item[1]).slice(0, 80)])
    : fallbackDefinitions;

  return {
    definition: String(value.definition || "暂无释义").slice(0, 120),
    phonetic: String(value.phonetic || "/美音可用浏览器 TTS 播放/").slice(0, 60),
    morphology: morphology.length ? morphology : fallbackDefinitions,
  };
}

function positionPopover(anchor) {
  const rect = anchor.getBoundingClientRect();
  const width = Math.min(360, window.innerWidth - 32);
  const left = Math.min(Math.max(16, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 16);
  const below = rect.bottom + 12;
  const top = below + 260 > window.innerHeight ? Math.max(16, rect.top - 278) : below;
  els.popover.style.left = `${left}px`;
  els.popover.style.top = `${top}px`;
}

function closePopoverFromOutside(event) {
  if (!els.selectionPopover.hidden && !els.selectionPopover.contains(event.target) && event.target !== els.selectionTranslateButton) {
    els.selectionPopover.hidden = true;
  }
  if (els.popover.hidden) return;
  if (
    els.popover.contains(event.target)
    || els.selectionPopover.contains(event.target)
    || event.target === els.selectionTranslateButton
    || event.target.classList?.contains("word")
  ) return;
  hidePopover();
}

function hidePopover() {
  els.popover.hidden = true;
  if (activeToken) activeToken.classList.remove("active");
  activeToken = null;
}

function scheduleSelectionToolbar() {
  window.setTimeout(updateSelectionToolbar, 40);
}

function updateSelectionToolbar() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    hideSelectionToolbar();
    return;
  }

  const text = selection.toString().replace(/\s+/g, " ").trim();
  if (text.length < 2) {
    hideSelectionToolbar();
    return;
  }

  const range = selection.getRangeAt(0);
  const container = range.commonAncestorContainer.nodeType === Node.TEXT_NODE
    ? range.commonAncestorContainer.parentElement
    : range.commonAncestorContainer;
  if (!container || !els.reader.contains(container)) {
    hideSelectionToolbar();
    return;
  }

  selectedReaderText = text;
  selectedReaderRect = range.getBoundingClientRect();
  positionSelectionToolbar(selectedReaderRect);
  els.selectionTranslateButton.hidden = false;
}

function positionSelectionToolbar(rect) {
  const left = Math.min(Math.max(16, rect.left + rect.width / 2 - 23), window.innerWidth - 62);
  const top = rect.top > 54 ? rect.top - 46 : rect.bottom + 8;
  els.selectionTranslateButton.style.left = `${left}px`;
  els.selectionTranslateButton.style.top = `${Math.max(12, top)}px`;
}

function hideSelectionToolbar() {
  els.selectionTranslateButton.hidden = true;
}

function hideSelectionUI() {
  hideSelectionToolbar();
  els.selectionPopover.hidden = true;
}

async function translateSelection(event) {
  event.stopPropagation();
  const text = selectedReaderText;
  if (!text) return;

  hidePopover();
  hideSelectionToolbar();
  els.selectionSource.textContent = text;
  els.selectionResult.textContent = "正在翻译选中内容...";
  positionSelectionPopover(selectedReaderRect);
  els.selectionPopover.hidden = false;

  try {
    els.selectionResult.textContent = await requestSelectionTranslation(text);
  } catch (error) {
    els.selectionResult.textContent = `选区翻译失败：${error.message}`;
  }
}

function positionSelectionPopover(rect) {
  const width = Math.min(420, window.innerWidth - 32);
  const fallback = { left: window.innerWidth / 2 - width / 2, bottom: 120, top: 120, width: 0 };
  const anchor = rect || fallback;
  const left = Math.min(Math.max(16, anchor.left + anchor.width / 2 - width / 2), window.innerWidth - width - 16);
  const top = anchor.bottom + 14 + 240 > window.innerHeight ? Math.max(16, anchor.top - 260) : anchor.bottom + 14;
  els.selectionPopover.style.left = `${left}px`;
  els.selectionPopover.style.top = `${top}px`;
}

function speak(wordInfo) {
  if (!wordInfo || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(wordInfo.word);
  utterance.lang = "en-US";
  utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
}

function saveCurrentWord() {
  if (!currentWord) return;
  const exists = vocab.some(item => item.word === currentWord.word);
  if (!exists) {
    vocab.unshift({ ...currentWord, addedAt: new Date().toISOString() });
    saveJSON(STORAGE_KEYS.vocab, vocab);
    renderVocab();
  }
  els.addWordButton.classList.add("saved");
  els.addWordButton.textContent = "✓";
  els.addWordButton.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }],
    { duration: 260, easing: "ease-out" }
  );
}

function renderVocab() {
  els.vocabCount.textContent = String(vocab.length);
  els.drawerSubtitle.textContent = vocab.length ? `${vocab.length} 个生词，按添加时间倒序` : "还没有保存生词";
  els.vocabList.replaceChildren();

  if (!vocab.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = `<span>Aa</span><p>点击阅读区里的单词，再按 + 加入这里。</p>`;
    els.vocabList.append(empty);
    return;
  }

  vocab.forEach(item => {
    const row = document.createElement("article");
    row.className = "vocab-item";
    row.innerHTML = `
      <div>
        <h3>${escapeHTML(item.word)}</h3>
        <p>${escapeHTML(item.definition)}</p>
      </div>
      <button class="remove-button" type="button" aria-label="删除 ${escapeHTML(item.word)}">×</button>
    `;
    row.querySelector("button").addEventListener("click", () => removeWord(item.word));
    els.vocabList.append(row);
  });
}

function removeWord(word) {
  vocab = vocab.filter(item => item.word !== word);
  saveJSON(STORAGE_KEYS.vocab, vocab);
  renderVocab();
}

function clearVocab() {
  if (!vocab.length) return;
  if (!confirm("清空当前生词本？")) return;
  vocab = [];
  saveJSON(STORAGE_KEYS.vocab, vocab);
  renderVocab();
}

function openDrawer() {
  els.scrim.hidden = false;
  els.drawer.classList.add("open");
  els.drawer.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  els.drawer.classList.remove("open");
  els.drawer.setAttribute("aria-hidden", "true");
  window.setTimeout(() => {
    if (!els.drawer.classList.contains("open")) els.scrim.hidden = true;
  }, 220);
}

async function translateArticle() {
  const text = els.sourceText.value.trim();
  if (!text) return;

  els.translateButton.disabled = true;
  els.translateButton.textContent = "翻译中";
  els.translationPanel.hidden = false;
  els.translationText.textContent = "正在生成中文参考译文...";

  try {
    els.translationText.textContent = await requestTranslation(text);
  } catch (error) {
    els.translationText.textContent = `翻译接口暂不可用：${error.message}。当前可在设置里填入 OpenAI 兼容接口，或继续使用本地阅读与生词功能。`;
  } finally {
    els.translateButton.disabled = false;
    els.translateButton.textContent = "整段翻译";
  }
}

async function requestTranslation(text) {
  if (!hasAISettings()) {
    return localTranslation(text);
  }

  const headers = {
    "Content-Type": "application/json",
  };
  if (settings.key) headers.Authorization = `Bearer ${settings.key}`;

  const response = await fetch(settings.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: settings.model,
      messages: [
        { role: "system", content: "你是英文阅读助手。把用户英文段落翻译成自然、准确、适合中文学习者理解的中文，只输出译文。" },
        { role: "user", content: text },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || "接口已返回，但没有找到译文内容。";
}

async function requestSelectionTranslation(text) {
  if (!hasAISettings()) {
    return "未配置 AI 接口，暂时只能使用整段翻译的本地演示译文。";
  }

  const headers = {
    "Content-Type": "application/json",
  };
  if (settings.key) headers.Authorization = `Bearer ${settings.key}`;

  const response = await fetch(settings.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: settings.model,
      messages: [
        { role: "system", content: "把英文短语或句子翻译成自然中文。只输出译文，不解释。" },
        { role: "user", content: text },
      ],
      temperature: 0.1,
      max_tokens: 260,
    }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || "接口已返回，但没有找到译文内容。";
}

function localTranslation(text) {
  const hints = {
    "Language learning becomes easier when attention is calm.": "当注意力保持平静时，语言学习会变得更容易。",
    "Instead of translating every sentence mechanically, an immersive reader helps you notice patterns, repeat useful words, and build confidence through context.": "沉浸式阅读器并不是机械地翻译每一句话，而是帮助你注意语言规律、重复有用词汇，并通过语境建立信心。",
    "Curiosity is the quiet engine behind durable memory.": "好奇心是持久记忆背后安静而稳定的动力。",
  };
  const known = Object.entries(hints).reduce((result, [source, target]) => result.replace(source, target), text);
  if (known !== text) return known;
  return "本地演示模式：已保留原文结构。要获得精准整段翻译，请点击右上角设置，填入 OpenAI / DeepSeek / 通义千问等 OpenAI 兼容接口地址、Key 和模型名。";
}

function saveSettings() {
  settings = {
    endpoint: els.apiEndpoint.value.trim(),
    key: els.apiKey.value.trim(),
    model: els.apiModel.value.trim(),
  };
  saveJSON(STORAGE_KEYS.settings, settings);
}

function hasAISettings() {
  if (!settings.endpoint || !settings.model) return false;
  if (settings.key) return true;
  if (settings.endpoint.startsWith("/")) return true;
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(settings.endpoint);
}

function printVocab() {
  if (!vocab.length) return;
  const existing = document.querySelector(".print-page");
  if (existing) existing.remove();

  const page = els.printTemplate.content.firstElementChild.cloneNode(true);
  page.querySelector(".print-date").textContent = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const tbody = page.querySelector("tbody");
  vocab.forEach(item => {
    const tr = document.createElement("tr");
    const morph = item.morphology.map(([label, value]) => `${label}: ${value}`).join("；");
    tr.innerHTML = `
      <td>${escapeHTML(item.word)}</td>
      <td>${escapeHTML(item.phonetic)}</td>
      <td>${escapeHTML(item.definition)}</td>
      <td>${escapeHTML(morph)}</td>
    `;
    tbody.append(tr);
  });
  document.body.append(page);
  document.body.classList.add("printing");
  window.print();
  document.body.classList.remove("printing");
}

function handleKeys(event) {
  if (event.key !== "Escape") return;
  hidePopover();
  hideSelectionUI();
  closeDrawer();
}

let touchStart = null;

function rememberTouchStart(event) {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}

function handleEdgeSwipe(event) {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = Math.abs(touch.clientY - touchStart.y);
  const startedAtRightEdge = touchStart.x > window.innerWidth - 28;
  if (startedAtRightEdge && dx < -56 && dy < 80) openDrawer();
  touchStart = null;
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
