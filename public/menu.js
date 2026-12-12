"use strict";

const storageKey = "wortwelten-dungeon-v1";
const defaultWords = [
  ["willkommen (bei / in)","welcome (to)"],
  ["Hallo.","Hello."],
  ["ich bin","I\u0027m (= I am)"],
  ["Wie heißt du?","What\u0027s your name?"],
  ["Hi, Hallo","Hi"],
  ["Mein Name ist ... / Ich heiße ...","My name is ..."],
  ["Wie geht es dir?","How are you?"],
  ["Mir geht es gut.","I\u0027m fine."],
  ["okay","OK / okay"],
  ["Danke.","Thank you. / Thanks."],
  ["Und du?","And you?"],
  ["Es ist Zeit zu gehen.","It\u0027s time to go."],
  ["Auf Wiedersehen., Tschüss!","Bye., Goodbye."],
  ["ja","yes"],
  ["die (auch Pl.); der; das","the"],
  ["Fledermaus","bat"],
  ["Schön, dich kennen zu lernen.","Nice to meet you."],
  ["Ich mag Englisch.","I like English."],
  ["blau","blue"],
  ["rot","red"],
  ["weiß","white"],
  ["grün","green"],
  ["braun","brown"],
  ["grau","grey"],
  ["pink; rosa","pink"],
  ["gelb","yellow"],
  ["orange","orange"],
  ["im Park","in a park"],
  ["Farbe","colour"],
  ["Haustier","pet"],
  ["Hund","dog"],
  ["Zahl; Nummer","number"],
  ["Leute; Menschen","people"],
  ["Jungen; Buben","boys"],
  ["Essen; Lebensmittel","food"],
  ["Pommes frites","chips"],
  ["Ich sehe was, was du nicht siehst und das ist ...","I spy with my little eye, something ..."],
  ["Skateboard","skateboard"],
  ["Ich kann Fahrrad fahren.","I can ride a bike."],
  ["spielen","to play"],
  ["aus; von","from"],
  ["das; dies","this"],
  ["cool, super","cool"],
  ["Fußball","football"],
  ["Fan","fan"],
  ["elf","eleven"],
  ["Wie alt bist du?","How old are you?"],
  ["alt","old"],
  ["Woher kommst du?","Where are you from?"],
  ["sie sind","they\u0027re (= they are)"],
  ["zwölf","twelve"],
  ["Foto","photo"],
  ["Deutschland","Germany"],
  ["ihr","her"],
  ["Familie","family"],
  ["wir sind","we\u0027re (= we are)"],
  ["Garten","garden"],
  ["hier","here"],
  ["sie ist","she\u0027s (= she is)"],
  ["Schwester","sister"],
  ["ich habe; ich besitze","I have"],
  ["keine Brüder","no brothers"],
  ["Bruder","brother"],
  ["hier: ich","me"],
  ["unser","our"],
  ["Vater","father"],
  ["er ist","he\u0027s (= he is)"],
  ["Mutter","mother"],
  ["auch","too"],
  ["Papa; Vati","dad"],
  ["Freund; Freundin","friend"],
  ["Mama; Mutti","mum"],
  ["das ist","that\u0027s (= that is)"],
  ["England","England"],
  ["von","of"],
  ["sein","to be"],
  ["du bist; ihr seid; Sie sind","you\u0027re (= you are)"],
  ["Grill; Grillfest","barbecue"],
  ["Box; Kiste; Schachtel","box"],
  ["Tisch","table"],
  ["Telefon","phone"],
  ["Ball","ball"],
  ["Helm","helmet"],
  ["Buch; Heft","book"],
  ["Stuhl","chair"],
  ["Baum","tree"],
  ["Leiter","ladder"],
  ["hinter","behind"],
  ["Haus","house"],
  ["da ist, dort ist; es gibt","there\u0027s (= there is)"],
  ["neben","next to"],
  ["Teddybär","teddy"],
  ["auf; an; am","on"],
  ["unter","under"],
  ["da sind; es gibt","there are"],
  ["richtig, korrekt","right"],
  ["falsch","wrong"],
  ["zu Hause; Heim","home"],
  ["zu Hause; daheim","at home"],
  ["Wohnung","flat"],
  ["Balkon","balcony"],
  ["wer","who"],
  ["Bist du bereit?","Are you ready?"],
  ["nein","no"],
  ["ich kann ... nicht finden","I can\u0027t find ..."],
  ["Welche Farbe hat ...?","What colour is ...?"],
  ["Tasche; Tüte; Sack","bag"],
  ["Durcheinander; Unordnung","mess"],
  ["wer ist","who\u0027s (= who is)"],
  ["Herr (Anrede)","Mr"],
  ["Frau (Anrede)","Mrs"],
  ["Nachbar, Nachbarin","neighbour"],
  ["Samstag","Saturday"],
  ["Holz","wood"],
  ["beschäftigt","busy"],
  ["später","later"],
  ["dann, danach","then"],
  ["Nacht","night"],
  ["merkwürdig, komisch, lustig","funny"],
  ["Geräusch","noise"],
  ["niemand","no one"],
  ["Wind","wind"],
  ["Bild","picture"]
];
const startScreen = document.getElementById("start-screen");
const gameShell = document.getElementById("game-shell");
const belowGame = document.getElementById("below-game");
const underwaterShell = document.getElementById("underwater-shell");
const xenonShell = document.getElementById("xenon-shell");
const dragonShell = document.getElementById("dragon-shell");
const gtaShell = document.getElementById("gta-shell");
const towerShell = document.getElementById("td-shell");
const pongShell = document.getElementById("pong-shell");
const nfsShell = document.getElementById("nfs-shell");
const startForm = document.getElementById("start-form");
const startButton = document.getElementById("start-button");
const startUnderwaterButton = document.getElementById("start-underwater-button");
const startXenonButton = document.getElementById("start-xenon-button");
const startDragonButton = document.getElementById("start-dragon-button");
const startGtaButton = document.getElementById("start-gta-button");
const startTowerButton = document.getElementById("start-tower-button");
const startPongButton = document.getElementById("start-pong-button");
const startNfsButton = document.getElementById("start-nfs-button");
const profileForm = document.getElementById("profile-form");
const profileCreate = document.getElementById("profile-create");
const profileSelect = document.getElementById("player-select");
const profileStatus = document.getElementById("profile-status");
const nameInput = document.getElementById("player-name");
const wordForm = document.getElementById("word-form");
const germanInput = document.getElementById("word-german");
const englishInput = document.getElementById("word-english");
const wordStatus = document.getElementById("word-status");
const statsProfile = document.getElementById("stats-profile");
const wordEditor = document.getElementById("word-editor");
const wordList = document.getElementById("word-list");
const csvImportButton = document.getElementById("csv-import-button");
const csvFile = document.getElementById("csv-file");
const vocabDateFilterEl = document.getElementById("vocab-date-filter");
const vocabDateRangeText = document.getElementById("vocab-date-range-text");
const vocabDateCount = document.getElementById("vocab-date-count");
const vocabDateReset = document.getElementById("vocab-date-reset");
const vocabDualSlider = document.getElementById("vocab-dual-slider");
const vocabSliderFill = document.getElementById("vocab-slider-fill");
const vocabDateFrom = document.getElementById("vocab-date-from");
const vocabDateTo = document.getElementById("vocab-date-to");
const vocabDateScale = document.getElementById("vocab-date-scale");
const vocabDateNote = document.getElementById("vocab-date-note");
const vocabScopeLearning = document.getElementById("vocab-scope-learning");
const vocabScopeBase = document.getElementById("vocab-scope-base");
const vocabLearningPane = document.getElementById("vocab-learning-pane");
const vocabBasePane = document.getElementById("vocab-base-pane");
const baseAdminStatus = document.getElementById("base-admin-status");
const baseRepairBtn = document.getElementById("base-repair-btn");
const baseSeedBtn = document.getElementById("base-seed-btn");
const baseAuthBtn = document.getElementById("base-auth-btn");
const baseWordEditor = document.getElementById("base-word-editor");
const baseWordForm = document.getElementById("base-word-form");
const baseGermanInput = document.getElementById("base-word-german");
const baseEnglishInput = document.getElementById("base-word-english");
const baseCsvImportButton = document.getElementById("base-csv-import-button");
const baseCsvFile = document.getElementById("base-csv-file");
const baseWordStatus = document.getElementById("base-word-status");
const baseWordList = document.getElementById("base-word-list");
const masterHighscoreList = document.getElementById("master-highscore-list");
const masterHighscoreEmpty = document.getElementById("master-highscore-empty");
const highscoreList = document.getElementById("highscore-list");
const highscoreEmpty = document.getElementById("highscore-empty");
const underwaterHighscoreList = document.getElementById("underwater-highscore-list");
const underwaterHighscoreEmpty = document.getElementById("underwater-highscore-empty");
const xenonHighscoreList = document.getElementById("xenon-highscore-list");
const xenonHighscoreEmpty = document.getElementById("xenon-highscore-empty");
const dragonHighscoreList = document.getElementById("dragon-highscore-list");
const dragonHighscoreEmpty = document.getElementById("dragon-highscore-empty");
const gtaHighscoreList = document.getElementById("gta-highscore-list");
const gtaHighscoreEmpty = document.getElementById("gta-highscore-empty");
const towerHighscoreList = document.getElementById("tower-highscore-list");
const towerHighscoreEmpty = document.getElementById("tower-highscore-empty");
const pongHighscoreList = document.getElementById("pong-highscore-list");
const pongHighscoreEmpty = document.getElementById("pong-highscore-empty");
const nfsHighscoreList = document.getElementById("nfs-highscore-list");
const nfsHighscoreEmpty = document.getElementById("nfs-highscore-empty");
const highscoreScopeGlobal = document.getElementById("highscore-scope-global");
const highscoreScopeLocal = document.getElementById("highscore-scope-local");
const highscoreSubtitle = document.getElementById("highscore-subtitle");
const cloudAuthStatus = document.getElementById("cloud-auth-status");
const highscoreCleanupBtn = document.getElementById("highscore-cleanup-btn");
const storageStatus = document.getElementById("storage-status");
const CLOUD_MIGRATED_KEY = "wortwelten-cloud-migrated-v1";
let dataWritable = true;
let highscoreScope = "global";
let vocabScope = "learning";
let cloudUser = null;
let cloudHighscores = { dungeon: [], underwater: [], xenon: [], dragon: [], gta: [], tower: [], pong: [], nfs: [] };
let cloudLoaded = false;
let cloudErrorMessage = "";
let cloudAuthBusy = false;
let cloudBaseWords = [];
let cloudBaseLoaded = false;
let cloudBaseError = "";
let cloudBaseBusy = false;
let cloudProfiles = [];
let cloudProfilesLoaded = false;
let cloudPlayerWords = [];
let cloudPlayerWordsLoaded = false;
let cloudPlayerStats = [];
let cloudPlayerStatsMap = new Map();
let cloudProfileSyncError = "";
let cloudPlayerBusy = false;
let unsubscribeActiveProfile = null;
let subscribedProfileName = "";
let legacyMigrationRunning = false;
let cloudBridgeAttached = false;
const lastSubmittedCloud = { dungeon: "", underwater: "", xenon: "", dragon: "", gta: "", tower: "", pong: "", nfs: "" };
let appData = {
  cloudSyncVersion: 2,
  name: "",
  words: defaultWords.map(([german, english], i) => ({ id: `starter-${i}`, german, english, right: 0, wrong: 0 })),
  localWords: [],
  baseWordsCache: [],
  highscores: [],
  underwaterHighscores: [],
  xenonHighscores: [],
  dragonHighscores: [],
  gtaHighscores: [],
  towerHighscores: [],
  pongHighscores: [],
  nfsHighscores: [],
  profiles: [],
  vocabDateFilter: null,
  learningStatsVersion: 1,
  starterVocabularyVersion: 1,
  localVocabularyVersion: 1
};

function nameKey(name) {
  return name.trim().toLocaleLowerCase();
}

function validRun(run) {
  return run == null || (typeof run.name === "string" && run.name.trim() &&
    Number.isSafeInteger(run.index) && run.index >= 0 &&
    Number.isSafeInteger(run.correctCount) && run.correctCount >= 0 && run.correctCount <= run.index &&
    Number.isSafeInteger(run.score) && run.score >= 0 &&
    Number.isSafeInteger(run.lifeQuarters) && run.lifeQuarters > 0 &&
    (run.lastWordId === null || typeof run.lastWordId === "string"));
}

function validStats(stats) {
  return Array.isArray(stats) && stats.every(item => item && typeof item.id === "string" &&
    Number.isSafeInteger(item.right) && item.right >= 0 &&
    Number.isSafeInteger(item.wrong) && item.wrong >= 0 &&
    (item.category === undefined || ["nochNicht", "soLala", "sicher"].includes(item.category)) &&
    (item.correctStreak === undefined || (Number.isSafeInteger(item.correctStreak) && item.correctStreak >= 0 && item.correctStreak <= 2))) &&
    new Set(stats.map(item => item.id)).size === stats.length;
}

function showStorageError(error) {
  dataWritable = false;
  startButton.disabled = true;
  startUnderwaterButton.disabled = true;
  if (startXenonButton) startXenonButton.disabled = true;
  if (startDragonButton) startDragonButton.disabled = true;
  if (startGtaButton) startGtaButton.disabled = true;
  if (startTowerButton) startTowerButton.disabled = true;
  if (startPongButton) startPongButton.disabled = true;
  if (startNfsButton) startNfsButton.disabled = true;
  profileCreate.disabled = true;
  profileSelect.disabled = true;
  wordEditor.disabled = true;
  storageStatus.textContent = `Speichern nicht möglich: ${error instanceof Error ? error.message : String(error)}. Bitte Browser-Speicher prüfen; deine Daten werden nicht überschrieben.`;
  storageStatus.hidden = false;
}

function validHighscoreList(list) {
  return Array.isArray(list) && list.every(entry => typeof entry.name === "string" &&
    Number.isSafeInteger(entry.score) && entry.score >= 0 && typeof entry.date === "string" && !Number.isNaN(Date.parse(entry.date)));
}

function validWordItem(word) {
  return word && typeof word.id === "string" && typeof word.german === "string" && word.german.trim() &&
    typeof word.english === "string" && word.english.trim() && Number.isSafeInteger(word.right) && word.right >= 0 &&
    Number.isSafeInteger(word.wrong) && word.wrong >= 0;
}

function validAppData(data) {
  if (!data || typeof data.name !== "string") return false;
  if (data.cloudSyncVersion === 2) {
    return (data.highscores === undefined || validHighscoreList(data.highscores)) &&
      (data.underwaterHighscores === undefined || validHighscoreList(data.underwaterHighscores)) &&
      (data.xenonHighscores === undefined || validHighscoreList(data.xenonHighscores)) &&
      (data.dragonHighscores === undefined || validHighscoreList(data.dragonHighscores)) &&
      (data.gtaHighscores === undefined || validHighscoreList(data.gtaHighscores)) &&
      (data.towerHighscores === undefined || validHighscoreList(data.towerHighscores)) &&
      (data.pongHighscores === undefined || validHighscoreList(data.pongHighscores)) &&
      (data.nfsHighscores === undefined || validHighscoreList(data.nfsHighscores)) &&
      (data.vocabDateFilter == null || (typeof data.vocabDateFilter === "object" &&
        (data.vocabDateFilter.from == null || typeof data.vocabDateFilter.from === "string") &&
        (data.vocabDateFilter.to == null || typeof data.vocabDateFilter.to === "string")));
  }
  return Array.isArray(data.words) && data.words.length >= 2 &&
    data.words.every(validWordItem) &&
    new Set(data.words.map(word => word.id)).size === data.words.length &&
    new Set(data.words.map(word => word.english.trim().toLocaleLowerCase())).size === data.words.length &&
    (data.localWords === undefined || (Array.isArray(data.localWords) && data.localWords.every(validWordItem))) &&
    (data.baseWordsCache === undefined || (Array.isArray(data.baseWordsCache) &&
      data.baseWordsCache.every(word => word && typeof word.id === "string" &&
        typeof word.german === "string" && word.german.trim() &&
        typeof word.english === "string" && word.english.trim()))) &&
    (data.localVocabularyVersion === undefined || data.localVocabularyVersion === 1) &&
    validHighscoreList(data.highscores) &&
    (data.underwaterHighscores === undefined || validHighscoreList(data.underwaterHighscores)) &&
    (data.xenonHighscores === undefined || validHighscoreList(data.xenonHighscores)) &&
    (data.learningStatsVersion === undefined || data.learningStatsVersion === 1) &&
    (data.starterVocabularyVersion === undefined || data.starterVocabularyVersion === 1) &&
    (data.linkedVocabulary == null || typeof data.linkedVocabulary === "boolean") &&
    (!data.linkedVocabulary || typeof data.fileLinkId === "string") &&
    (data.vocabularyArchive == null || (Array.isArray(data.vocabularyArchive) &&
      data.vocabularyArchive.every(word => word && typeof word.id === "string" &&
        Number.isSafeInteger(word.right) && word.right >= 0 && Number.isSafeInteger(word.wrong) && word.wrong >= 0))) &&
    (data.vocabDateFilter == null || (typeof data.vocabDateFilter === "object" &&
      (data.vocabDateFilter.from == null || typeof data.vocabDateFilter.from === "string") &&
      (data.vocabDateFilter.to == null || typeof data.vocabDateFilter.to === "string"))) &&
    validRun(data.run) &&
    (data.profiles === undefined || (Array.isArray(data.profiles) &&
      data.profiles.every(profile => profile && typeof profile.name === "string" && nameKey(profile.name) &&
        validStats(profile.stats) && validRun(profile.run) &&
        (!profile.run || nameKey(profile.run.name) === nameKey(profile.name))) &&
      new Set(data.profiles.map(profile => nameKey(profile.name))).size === data.profiles.length));
}

let legacyLocalSnapshot = null;
let hasCompletedCloudMigration = false;
try {
  hasCompletedCloudMigration = localStorage.getItem(CLOUD_MIGRATED_KEY) === "1";
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) {
    const parsed = JSON.parse(saved);
    if (!validAppData(parsed)) throw new Error("Die gespeicherten Daten haben ein ungültiges Format");
    if (parsed.cloudSyncVersion === 2) {
      appData = {
        ...appData,
        name: parsed.name || "",
        vocabDateFilter: parsed.vocabDateFilter || null,
        highscores: parsed.highscores || [],
        underwaterHighscores: parsed.underwaterHighscores || [],
        xenonHighscores: parsed.xenonHighscores || [],
        dragonHighscores: parsed.dragonHighscores || [],
        gtaHighscores: parsed.gtaHighscores || [],
        towerHighscores: parsed.towerHighscores || [],
        pongHighscores: parsed.pongHighscores || [],
        nfsHighscores: parsed.nfsHighscores || [],
      };
      hasCompletedCloudMigration = true;
    } else {
      const legacyLocalWords = Array.isArray(parsed.localWords)
        ? parsed.localWords
        : (parsed.words || []).filter(w => !String(w.id || "").startsWith("starter-"));
      const legacyProfiles = Array.isArray(parsed.profiles)
        ? parsed.profiles
        : (parsed.name && parsed.name.trim() ? [{ name: parsed.name.trim(), stats: [] }] : []);
      if (!hasCompletedCloudMigration && (legacyProfiles.length > 0 || legacyLocalWords.length > 0)) {
        legacyLocalSnapshot = {
          profiles: legacyProfiles.map(p => ({
            name: p.name,
            stats: (p.stats || []).filter(s => s && (s.right > 0 || s.wrong > 0)),
          })),
          localWords: legacyLocalWords.map(w => ({
            id: w.id,
            german: w.german,
            english: w.english,
          })),
        };
      }
      appData = {
        ...appData,
        name: parsed.name || "",
        vocabDateFilter: parsed.vocabDateFilter || null,
        baseWordsCache: parsed.baseWordsCache || [],
        highscores: parsed.highscores || [],
        underwaterHighscores: parsed.underwaterHighscores || [],
        xenonHighscores: parsed.xenonHighscores || [],
      };
    }
  } else {
    hasCompletedCloudMigration = true;
  }
} catch (error) {
  showStorageError(error);
}

function saveAppData(next) {
  appData = next;
  if (!dataWritable) return false;
  // Do not overwrite unmigrated legacy local data until cloud migration finishes
  if (legacyLocalSnapshot && !hasCompletedCloudMigration) {
    return true;
  }
  try {
    const lightweightPrefs = {
      cloudSyncVersion: 2,
      name: next.name || "",
      vocabDateFilter: next.vocabDateFilter || null,
      highscores: next.highscores || [],
      underwaterHighscores: next.underwaterHighscores || [],
      xenonHighscores: next.xenonHighscores || [],
      dragonHighscores: next.dragonHighscores || [],
      gtaHighscores: next.gtaHighscores || [],
      towerHighscores: next.towerHighscores || [],
      pongHighscores: next.pongHighscores || [],
      nfsHighscores: next.nfsHighscores || [],
    };
    localStorage.setItem(storageKey, JSON.stringify(lightweightPrefs));
    return true;
  } catch (error) {
    showStorageError(error);
    return false;
  }
}

const DEFAULT_STARTER_CREATED_AT = "2026-11-22T09:42:45.438Z";

function inferWordCreatedAt(word) {
  if (word && typeof word.createdAt === "string" && !Number.isNaN(Date.parse(word.createdAt))) {
    return word.createdAt;
  }
  if (word && typeof word.id === "string") {
    const match = /^(?:base-fixed-|base-|local-|csv-|word-mig-|word-)(\d{12,14})(?:-|$)/.exec(word.id);
    if (match) {
      const ms = Number.parseInt(match[1], 10);
      if (Number.isFinite(ms) && ms > 1577836800000 && ms < 4102444800000) {
        return new Date(ms).toISOString();
      }
    }
    if (word.id.startsWith("starter-")) {
      return DEFAULT_STARTER_CREATED_AT;
    }
  }
  return DEFAULT_STARTER_CREATED_AT;
}

function wordDateKey(word) {
  const date = new Date(inferWordCreatedAt(word));
  if (Number.isNaN(date.getTime())) return DEFAULT_STARTER_CREATED_AT.slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatGermanDate(dateKey) {
  const parts = String(dateKey || "").split("-");
  if (parts.length !== 3) return String(dateKey || "");
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatShortGermanDate(dateKey, includeYear = false) {
  const parts = String(dateKey || "").split("-");
  if (parts.length !== 3) return String(dateKey || "");
  return includeYear ? `${parts[2]}.${parts[1]}.${parts[0].slice(2)}` : `${parts[2]}.${parts[1]}.`;
}

function availableImportDates(words = appData.words) {
  const set = new Set();
  for (const word of words) {
    set.add(wordDateKey(word));
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

function resolvedVocabDateFilter(words = appData.words) {
  const dates = availableImportDates(words);
  if (!dates.length) {
    return { dates: [], fromIndex: 0, toIndex: 0, fromDate: null, toDate: null, active: false };
  }
  const saved = appData.vocabDateFilter;
  let fromIndex = 0;
  let toIndex = dates.length - 1;
  if (saved && saved.from) {
    const idx = dates.findIndex(d => d >= saved.from);
    fromIndex = idx === -1 ? dates.length - 1 : idx;
  }
  if (saved && saved.to) {
    let idx = -1;
    for (let i = dates.length - 1; i >= 0; i--) {
      if (dates[i] <= saved.to) { idx = i; break; }
    }
    toIndex = idx === -1 ? 0 : idx;
  }
  if (fromIndex > toIndex) {
    fromIndex = toIndex;
  }
  const active = fromIndex > 0 || toIndex < dates.length - 1;
  return {
    dates,
    fromIndex,
    toIndex,
    fromDate: dates[fromIndex],
    toDate: dates[toIndex],
    active
  };
}

function wordsMatchingDateFilter(words = appData.words) {
  const filter = resolvedVocabDateFilter(words);
  if (!filter.active) return words;
  return words.filter(word => {
    const key = wordDateKey(word);
    return key >= filter.fromDate && key <= filter.toDate;
  });
}

function defaultStarterWordObjects() {
  return defaultWords.map(([german, english], index) => ({
    id: `starter-${index}`,
    german,
    english,
    createdAt: DEFAULT_STARTER_CREATED_AT,
    right: 0,
    wrong: 0
  }));
}

const DE_CSV_HEADERS = new Set(["deutsch", "german", "de"]);
const EN_CSV_HEADERS = new Set(["englisch", "english", "en"]);

function isVocabularyHeaderPair(german, english) {
  const g = String(german || "").trim().toLocaleLowerCase();
  const e = String(english || "").trim().toLocaleLowerCase();
  return (DE_CSV_HEADERS.has(g) && EN_CSV_HEADERS.has(e)) || (EN_CSV_HEADERS.has(g) && DE_CSV_HEADERS.has(e));
}

function isSwappedImportWordId(id) {
  return typeof id === "string" && (id.startsWith("base-1796061316942-") || id.startsWith("base-1796061316943-"));
}

function computeBaseVocabularyRepairPlan(words = cloudBaseWords) {
  const cleanEnglish = new Set();
  const existingIds = new Set();
  for (const word of words) {
    existingIds.add(word.id);
    if (!isVocabularyHeaderPair(word.german, word.english) && !isSwappedImportWordId(word.id)) {
      cleanEnglish.add(word.english.trim().toLocaleLowerCase());
    }
  }

  const deleteIds = [];
  const replacements = [];
  for (const word of words) {
    if (isVocabularyHeaderPair(word.german, word.english)) {
      deleteIds.push(word.id);
      continue;
    }
    if (isSwappedImportWordId(word.id)) {
      deleteIds.push(word.id);
      const newGerman = word.english.trim();
      const newEnglish = word.german.trim();
      const key = newEnglish.toLocaleLowerCase();
      if (!newGerman || !newEnglish || cleanEnglish.has(key)) {
        continue;
      }
      cleanEnglish.add(key);
      let newId = word.id.replace(/^base-/, "base-fixed-");
      while (existingIds.has(newId)) newId += "-1";
      existingIds.add(newId);
      replacements.push({
        oldId: word.id,
        id: newId,
        german: newGerman,
        english: newEnglish,
        createdAt: inferWordCreatedAt(word)
      });
    }
  }

  return {
    deleteIds,
    replacements,
    swappedCount: replacements.length,
    removedOnlyCount: deleteIds.length - replacements.length
  };
}

function normalizeBaseWordList(rawWords) {
  const plan = computeBaseVocabularyRepairPlan(rawWords);
  if (!plan.deleteIds.length) {
    return rawWords.map(word => ({
      id: word.id,
      german: word.german,
      english: word.english,
      createdAt: inferWordCreatedAt(word),
      right: 0,
      wrong: 0
    }));
  }
  const deleteSet = new Set(plan.deleteIds);
  const replacementByOldId = new Map(plan.replacements.map(item => [item.oldId, item]));
  const normalized = [];
  for (const word of rawWords) {
    const replacement = replacementByOldId.get(word.id);
    if (replacement) {
      normalized.push({
        id: replacement.id,
        german: replacement.german,
        english: replacement.english,
        createdAt: replacement.createdAt,
        right: 0,
        wrong: 0
      });
    } else if (!deleteSet.has(word.id)) {
      normalized.push({
        id: word.id,
        german: word.german,
        english: word.english,
        createdAt: inferWordCreatedAt(word),
        right: 0,
        wrong: 0
      });
    }
  }
  return normalized;
}

function effectiveBaseWordObjects(data = appData) {
  if (cloudBaseLoaded && cloudBaseWords.length >= 2) {
    const normalized = normalizeBaseWordList(cloudBaseWords);
    if (normalized.length >= 2) return normalized;
  }
  if (Array.isArray(data.baseWordsCache) && data.baseWordsCache.length >= 2) {
    const normalized = normalizeBaseWordList(data.baseWordsCache);
    if (normalized.length >= 2) return normalized;
  }
  return defaultStarterWordObjects();
}

function rebuildEffectiveWords(playerWords = cloudPlayerWords, data = appData) {
  const baseWords = effectiveBaseWordObjects(data);
  const combined = [];
  const seenIds = new Set();
  const seenEnglish = new Set();
  for (const word of baseWords) {
    const key = word.english.trim().toLocaleLowerCase();
    if (seenIds.has(word.id) || seenEnglish.has(key)) continue;
    seenIds.add(word.id);
    seenEnglish.add(key);
    combined.push(word);
  }
  for (const word of playerWords || []) {
    const key = word.english.trim().toLocaleLowerCase();
    if (seenIds.has(word.id) || seenEnglish.has(key)) continue;
    seenIds.add(word.id);
    seenEnglish.add(key);
    combined.push({
      id: word.id,
      german: word.german,
      english: word.english,
      createdAt: inferWordCreatedAt(word),
      right: 0,
      wrong: 0
    });
  }
  return combined.length >= 2 ? combined : defaultStarterWordObjects();
}

appData.words = rebuildEffectiveWords(cloudPlayerWords, appData);

const GAME_VIEWPORT_SPECS = [
  {
    id: "dungeon",
    button: startButton,
    noteEl: document.getElementById("viewport-note-dungeon"),
    minPortraitW: 320, minPortraitH: 460,
    minLandscapeW: 480, minLandscapeH: 260,
    hintRotate: "Anzeige im aktuellen Format zu eng – bitte Gerät drehen.",
    hintTooSmall: "Display zu klein (mind. 480 × 260 px) – größeres Gerät oder Fenster nutzen."
  },
  {
    id: "underwater",
    button: startUnderwaterButton,
    noteEl: document.getElementById("viewport-note-underwater"),
    minPortraitW: 320, minPortraitH: 460,
    minLandscapeW: 500, minLandscapeH: 270,
    hintRotate: "Anzeige im aktuellen Format zu eng – bitte Gerät drehen.",
    hintTooSmall: "Display zu klein (mind. 500 × 270 px) – größeres Gerät oder Fenster nutzen."
  },
  {
    id: "xenon",
    button: startXenonButton,
    noteEl: document.getElementById("viewport-note-xenon"),
    minPortraitW: 320, minPortraitH: 460,
    minLandscapeW: 500, minLandscapeH: 270,
    hintRotate: "Anzeige im aktuellen Format zu eng – bitte Gerät drehen.",
    hintTooSmall: "Display zu klein (mind. 500 × 270 px) – größeres Gerät oder Fenster nutzen."
  },
  {
    id: "dragon",
    button: startDragonButton,
    noteEl: document.getElementById("viewport-note-dragon"),
    minPortraitW: 340, minPortraitH: 500,
    minLandscapeW: 520, minLandscapeH: 280,
    hintRotate: "Im Hochformat zu schmal – bitte ins Querformat drehen oder Tablet/PC nutzen.",
    hintTooSmall: "Display zu klein für Drachenfeuer (mind. 520 × 280 px – Tablet oder PC empfohlen)."
  },
  {
    id: "gta",
    button: startGtaButton,
    noteEl: document.getElementById("viewport-note-gta"),
    minPortraitW: 340, minPortraitH: 520,
    minLandscapeW: 540, minLandscapeH: 290,
    hintRotate: "Im Hochformat zu eng – bitte ins Querformat drehen oder Tablet/PC nutzen.",
    hintTooSmall: "Display zu klein für Neon-City Turbo (mind. 540 × 290 px – Tablet oder PC empfohlen)."
  },
  {
    id: "tower",
    button: startTowerButton,
    noteEl: document.getElementById("viewport-note-tower"),
    minPortraitW: 600, minPortraitH: 640,
    minLandscapeW: 620, minLandscapeH: 320,
    hintRotate: "Im Hochformat zu schmal für Turmbau & Vokabel-Schmiede – bitte ins Querformat drehen oder Tablet/PC nutzen.",
    hintTooSmall: "Display zu klein für Wortburg Defense (mind. 620 × 320 px – Tablet oder PC empfohlen)."
  },
  {
    id: "pong",
    button: startPongButton,
    noteEl: document.getElementById("viewport-note-pong"),
    minPortraitW: 340, minPortraitH: 480,
    minLandscapeW: 500, minLandscapeH: 270,
    hintRotate: "Im Hochformat zu eng – bitte ins Querformat drehen.",
    hintTooSmall: "Display zu klein für Retro-Pong (mind. 500 × 270 px – größeres Gerät nutzen)."
  },
  {
    id: "nfs",
    button: startNfsButton,
    noteEl: document.getElementById("viewport-note-nfs"),
    minPortraitW: 340, minPortraitH: 520,
    minLandscapeW: 540, minLandscapeH: 290,
    hintRotate: "Im Hochformat zu eng – bitte ins Querformat drehen oder Tablet/PC nutzen.",
    hintTooSmall: "Display zu klein für Midnight Turbo 3D (mind. 540 × 290 px – Tablet oder PC empfohlen)."
  }
];

let lastFileBusy = false;

function currentViewportSize() {
  const vw = Math.round(window.visualViewport ? window.visualViewport.width : window.innerWidth);
  const vh = Math.round(window.visualViewport ? window.visualViewport.height : window.innerHeight);
  return { vw, vh };
}

function evaluateGameViewport(spec) {
  const { vw, vh } = currentViewportSize();
  const isPortrait = vh > vw;
  const fitsNow = isPortrait
    ? (vw >= spec.minPortraitW && vh >= spec.minPortraitH)
    : (vw >= spec.minLandscapeW && vh >= spec.minLandscapeH);
  if (fitsNow) {
    return { ok: true, reason: "" };
  }
  const fitsIfRotatedToLandscape = isPortrait && (vh >= spec.minLandscapeW && vw >= spec.minLandscapeH);
  if (fitsIfRotatedToLandscape) {
    return { ok: false, reason: spec.hintRotate };
  }
  const fitsIfRotatedToPortrait = !isPortrait && (vh >= spec.minPortraitW && vw >= spec.minPortraitH);
  if (fitsIfRotatedToPortrait) {
    return { ok: false, reason: "Anzeige zu niedrig – bitte Gerät drehen oder Fenster vergrößern." };
  }
  return { ok: false, reason: spec.hintTooSmall };
}

function isGameViewportPlayable(gameId) {
  const spec = GAME_VIEWPORT_SPECS.find(item => item.id === gameId);
  return spec ? evaluateGameViewport(spec).ok : true;
}

function setFileBusy(busy) {
  lastFileBusy = Boolean(busy);
  const unavailable = lastFileBusy || cloudPlayerBusy || !dataWritable;
  const noProfile = !profileForName(selectedName);
  const syncUnavailable = !window.CloudPlayerSync;
  for (const spec of GAME_VIEWPORT_SPECS) {
    if (!spec.button) continue;
    const vp = evaluateGameViewport(spec);
    spec.button.disabled = unavailable || noProfile || !vp.ok;
    spec.button.classList.toggle("is-viewport-blocked", !vp.ok);
    if (!vp.ok) {
      spec.button.title = vp.reason;
    } else if (noProfile) {
      spec.button.title = "Bitte zuerst ein Spielerprofil auswählen.";
    } else {
      spec.button.removeAttribute("title");
    }
    if (spec.noteEl) {
      spec.noteEl.textContent = vp.reason;
      spec.noteEl.hidden = vp.ok;
    }
  }
  profileCreate.disabled = profileSelect.disabled = unavailable || syncUnavailable;
  wordEditor.disabled = unavailable || noProfile || syncUnavailable;
  if (baseWordEditor) {
    baseWordEditor.disabled = cloudBaseBusy;
  }
}

function validateWord(german, english, id = null) {
  if (!german || !english) return "Bitte beide Übersetzungen eingeben.";
  if (isVocabularyHeaderPair(german, english)) return "Kopfzeilen wie Deutsch/Englisch können nicht als Vokabel gespeichert werden.";
  if (appData.words.some(word => word.id !== id && word.english.trim().toLocaleLowerCase() === english.toLocaleLowerCase())) {
    return "Diese englische Übersetzung ist bereits vorhanden.";
  }
  return "";
}

function validateBaseWord(german, english, id = null) {
  if (!german || !english) return "Bitte beide Übersetzungen eingeben.";
  if (isVocabularyHeaderPair(german, english)) return "Kopfzeilen wie Deutsch/Englisch können nicht als Vokabel gespeichert werden.";
  if (cloudBaseWords.some(word => word.id !== id && word.english.trim().toLocaleLowerCase() === english.toLocaleLowerCase())) {
    return "Diese englische Übersetzung ist im Basiswortschatz bereits vorhanden.";
  }
  return "";
}

function wordCategory(word) {
  if (word.category !== undefined) return word.category;
  const attempts = word.right + word.wrong;
  if (attempts === 0 || word.right <= word.wrong) return "nochNicht";
  if (word.right >= 3 && word.right / attempts >= 0.8) return "sicher";
  return "soLala";
}

function profileForName(name) {
  const key = nameKey(name || "");
  if (!key) return undefined;
  return appData.profiles.find(profile => nameKey(profile.name) === key);
}

function wordsForPlayer(name, options = {}) {
  const isSelected = name && selectedName && nameKey(name) === nameKey(selectedName);
  const profile = profileForName(name);
  const stats = isSelected
    ? cloudPlayerStatsMap
    : new Map(profile && Array.isArray(profile.stats) ? profile.stats.map(item => [item.id, item]) : []);
  const filtered = wordsMatchingDateFilter(appData.words);
  const source = (!options.rawFilter && filtered.length < 2) ? appData.words : filtered;
  return source.map(word => {
    const item = stats.get(word.id);
    return {
      ...word,
      createdAt: inferWordCreatedAt(word),
      right: item ? item.right : 0,
      wrong: item ? item.wrong : 0,
      category: item && item.category,
      correctStreak: item ? item.correctStreak : 0,
      firstSeenAt: item && item.firstSeenAt,
      updatedAt: item && item.updatedAt,
    };
  });
}

let selectedName = appData.name ? appData.name.trim() : "";

function setVocabDateFilterRange(fromDate, toDate, persist = true) {
  const dates = availableImportDates(appData.words);
  const isFullRange = !dates.length || (
    (!fromDate || fromDate <= dates[0]) &&
    (!toDate || toDate >= dates[dates.length - 1])
  );
  const nextFilter = isFullRange ? null : { from: fromDate, to: toDate };
  if (persist && dataWritable) {
    saveAppData({ ...appData, vocabDateFilter: nextFilter });
  } else {
    appData = { ...appData, vocabDateFilter: nextFilter };
  }
}

function renderVocabDateFilter() {
  if (!vocabDateFilterEl || !vocabDateFrom || !vocabDateTo) return;
  const filter = resolvedVocabDateFilter(appData.words);
  if (!filter.dates.length) {
    vocabDateFilterEl.hidden = true;
    return;
  }
  vocabDateFilterEl.hidden = false;
  const maxIdx = Math.max(0, filter.dates.length - 1);
  const matched = wordsMatchingDateFilter(appData.words);

  if (vocabDateRangeText) {
    if (!filter.active) {
      vocabDateRangeText.textContent = filter.dates.length === 1
        ? `Alle (${formatGermanDate(filter.fromDate)})`
        : `Alle (${formatGermanDate(filter.fromDate)} – ${formatGermanDate(filter.toDate)})`;
    } else if (filter.fromDate === filter.toDate) {
      vocabDateRangeText.textContent = `Nur ${formatGermanDate(filter.fromDate)}`;
    } else {
      vocabDateRangeText.textContent = `${formatGermanDate(filter.fromDate)} – ${formatGermanDate(filter.toDate)}`;
    }
  }
  if (vocabDateCount) {
    vocabDateCount.textContent = `${matched.length} von ${appData.words.length} aktiv`;
  }
  if (vocabDateReset) {
    vocabDateReset.hidden = !filter.active;
  }

  vocabDateFrom.min = "0";
  vocabDateFrom.max = String(maxIdx);
  vocabDateFrom.value = String(filter.fromIndex);
  vocabDateFrom.disabled = maxIdx === 0;

  vocabDateTo.min = "0";
  vocabDateTo.max = String(maxIdx);
  vocabDateTo.value = String(filter.toIndex);
  vocabDateTo.disabled = maxIdx === 0;

  if (filter.fromIndex === filter.toIndex && filter.fromIndex === maxIdx) {
    vocabDateFrom.style.zIndex = "4";
    vocabDateTo.style.zIndex = "3";
  } else {
    vocabDateFrom.style.zIndex = "3";
    vocabDateTo.style.zIndex = "4";
  }

  if (vocabSliderFill) {
    if (maxIdx === 0) {
      vocabSliderFill.style.left = "0%";
      vocabSliderFill.style.width = "100%";
    } else {
      const leftPct = (filter.fromIndex / maxIdx) * 100;
      const widthPct = ((filter.toIndex - filter.fromIndex) / maxIdx) * 100;
      vocabSliderFill.style.left = `${leftPct}%`;
      vocabSliderFill.style.width = `${widthPct}%`;
    }
  }

  if (vocabDateScale) {
    vocabDateScale.replaceChildren();
    const years = new Set(filter.dates.map(d => d.slice(0, 4)));
    const includeYear = years.size > 1;
    if (filter.dates.length <= 6) {
      filter.dates.forEach((dateKey, idx) => {
        const tick = document.createElement("button");
        tick.type = "button";
        tick.className = "vocab-date-tick";
        if (idx >= filter.fromIndex && idx <= filter.toIndex) {
          tick.classList.add("is-in-range");
        }
        tick.textContent = formatShortGermanDate(dateKey, includeYear);
        tick.title = `Nur Vokabeln vom ${formatGermanDate(dateKey)} anzeigen`;
        tick.addEventListener("click", () => {
          if (filter.active && filter.fromDate === dateKey && filter.toDate === dateKey) {
            setVocabDateFilterRange(null, null, true);
          } else {
            setVocabDateFilterRange(dateKey, dateKey, true);
          }
          renderMenu();
        });
        vocabDateScale.append(tick);
      });
    } else {
      const startLabel = document.createElement("span");
      startLabel.className = "vocab-date-scale-label";
      startLabel.textContent = formatGermanDate(filter.dates[0]);
      const endLabel = document.createElement("span");
      endLabel.className = "vocab-date-scale-label";
      endLabel.textContent = formatGermanDate(filter.dates[filter.dates.length - 1]);
      vocabDateScale.append(startLabel, endLabel);
    }
  }

  if (vocabDateNote) {
    if (filter.active && matched.length < 2) {
      vocabDateNote.textContent = "Hinweis: Für Spiele werden mindestens 2 Vokabeln benötigt – im Spiel wird daher der gesamte Wortschatz genutzt.";
      vocabDateNote.hidden = false;
    } else {
      vocabDateNote.hidden = true;
    }
  }
}

function renderMenu() {
  profileSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = !cloudProfilesLoaded && window.CloudPlayerSync
    ? "Online-Profile werden geladen …"
    : "Profil auswählen";
  profileSelect.append(placeholder);
  for (const item of appData.profiles) {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = item.name;
    profileSelect.append(option);
  }
  const activeProfile = profileForName(selectedName);
  profileSelect.value = activeProfile ? activeProfile.name : "";
  if (cloudProfileSyncError) {
    statsProfile.textContent = cloudProfileSyncError;
  } else if (!cloudProfilesLoaded && window.CloudPlayerSync) {
    statsProfile.textContent = "Online-Profile, Vokabeln und Lernstände werden synchronisiert …";
  } else if (activeProfile) {
    statsProfile.textContent = cloudPlayerWordsLoaded
      ? `Online synchronisiert · Lernstand: ${activeProfile.name} (${cloudPlayerWords.length} eigene Online-Vokabel${cloudPlayerWords.length === 1 ? "" : "n"})`
      : `Lernstand & Vokabeln für ${activeProfile.name} werden online geladen …`;
  } else {
    statsProfile.textContent = "Wähle oder erstelle ein Spielerprofil, um Vokabeln, Eintragedaten und Lernstatistik online zu synchronisieren.";
  }
  setFileBusy(false);
  renderHighscores();
  renderBaseVocabulary();
  renderVocabDateFilter();
  wordList.replaceChildren();
  const words = wordsForPlayer(activeProfile ? activeProfile.name : "", { rawFilter: true });
  const playerWordIds = new Set(cloudPlayerWords.map(item => item.id));
  const categories = [["nochNicht", "Neu"], ["soLala", "Geht so lala"], ["sicher", "Geht super"]];
  categories.forEach(([key, label]) => {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.className = "word-group-heading";
    heading.textContent = label;
    section.append(heading);
    const group = words.filter(word => wordCategory(word) === key);
    if (!group.length) {
      const empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = "Keine Vokabeln.";
      section.append(empty);
    }
    group.forEach(word => {
      const isPlayerWord = playerWordIds.has(word.id);
      const row = document.createElement(isPlayerWord ? "form" : "div");
      row.className = "word-row";
      const fields = document.createElement("div");
      fields.className = "word-fields";
      let germanInputField = null;
      let englishInputField = null;
      if (isPlayerWord) {
        germanInputField = document.createElement("input");
        germanInputField.value = word.german;
        germanInputField.maxLength = 60;
        germanInputField.required = true;
        germanInputField.setAttribute("aria-label", `Deutsch: ${word.german}`);
        englishInputField = document.createElement("input");
        englishInputField.value = word.english;
        englishInputField.maxLength = 60;
        englishInputField.required = true;
        englishInputField.setAttribute("aria-label", `Englisch: ${word.english}`);
        fields.append(germanInputField, englishInputField);
      } else {
        const deSpan = document.createElement("span");
        deSpan.className = "word-readonly-text";
        deSpan.textContent = word.german;
        const enSpan = document.createElement("span");
        enSpan.className = "word-readonly-text word-readonly-text-en";
        enSpan.textContent = word.english;
        fields.append(deSpan, enSpan);
      }
      const stats = document.createElement("span");
      stats.className = "word-counts";
      stats.textContent = `${label} · ✓ ${word.right} / ✕ ${word.wrong}`;
      stats.setAttribute("aria-label", `${label}: ${word.right} richtig, ${word.wrong} falsch`);
      row.append(fields, stats);

      const origin = document.createElement("span");
      origin.className = "word-origin";
      if (isPlayerWord) {
        origin.textContent = `Online · ${formatGermanDate(wordDateKey(word))}`;
        row.append(origin);
        const actions = document.createElement("div");
        actions.className = "word-actions";
        const save = document.createElement("button");
        save.type = "submit";
        save.textContent = "SPEICHERN";
        save.disabled = cloudPlayerBusy;
        save.setAttribute("aria-label", `${word.german} speichern`);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "✕";
        remove.disabled = cloudPlayerBusy;
        remove.setAttribute("aria-label", `${word.german} entfernen`);
        actions.append(save, remove);
        row.append(actions);
        row.addEventListener("submit", async event => {
          event.preventDefault();
          const playerSync = window.CloudPlayerSync;
          if (!playerSync || !activeProfile || cloudPlayerBusy) return;
          const newGerman = germanInputField.value.trim();
          const newEnglish = englishInputField.value.trim();
          const error = validateWord(newGerman, newEnglish, word.id);
          if (error) { wordStatus.textContent = error; return; }
          cloudPlayerBusy = true;
          setFileBusy(true);
          try {
            await playerSync.updatePlayerWord(activeProfile.name, word.id, newGerman, newEnglish);
            wordStatus.textContent = "Vokabel online aktualisiert.";
          } catch (err) {
            wordStatus.textContent = err instanceof Error && !err.message.startsWith("{")
              ? err.message
              : "Online-Aktualisierung fehlgeschlagen.";
          } finally {
            cloudPlayerBusy = false;
            setFileBusy(false);
          }
        });
        remove.addEventListener("click", async () => {
          const playerSync = window.CloudPlayerSync;
          if (!playerSync || !activeProfile || cloudPlayerBusy) return;
          if (appData.words.length <= 2) { wordStatus.textContent = "Mindestens zwei Vokabeln werden für die Antwortauswahl benötigt."; return; }
          if (!window.confirm(`Online-Vokabel „${word.german}“ wirklich entfernen?`)) return;
          cloudPlayerBusy = true;
          setFileBusy(true);
          try {
            await playerSync.deletePlayerWord(activeProfile.name, word.id);
            wordStatus.textContent = "Vokabel online entfernt.";
          } catch (err) {
            wordStatus.textContent = err instanceof Error && !err.message.startsWith("{")
              ? err.message
              : "Online-Löschen fehlgeschlagen.";
          } finally {
            cloudPlayerBusy = false;
            setFileBusy(false);
          }
        });
      } else {
        const baseTag = cloudBaseLoaded && cloudBaseWords.length >= 2 ? "Basis" : "Standard";
        origin.textContent = `${baseTag} · ${formatGermanDate(wordDateKey(word))}`;
        row.append(origin);
      }
      section.append(row);
    });
    wordList.append(section);
  });
}

wordForm.addEventListener("submit", async event => {
  event.preventDefault();
  const playerSync = window.CloudPlayerSync;
  const activeProfile = profileForName(selectedName);
  if (!activeProfile) {
    wordStatus.textContent = "Bitte wähle zuerst ein Spielerprofil aus.";
    return;
  }
  if (!playerSync || cloudPlayerBusy) {
    wordStatus.textContent = "Online-Synchronisation ist noch nicht bereit.";
    return;
  }
  const german = germanInput.value.trim();
  const english = englishInput.value.trim();
  const error = validateWord(german, english);
  if (error) { wordStatus.textContent = error; return; }
  cloudPlayerBusy = true;
  setFileBusy(true);
  wordStatus.textContent = "Vokabel wird online gespeichert …";
  try {
    await playerSync.createPlayerWord(activeProfile.name, german, english);
    wordForm.reset();
    wordStatus.textContent = "Vokabel online gespeichert und für alle Spiele synchronisiert.";
  } catch (err) {
    wordStatus.textContent = err instanceof Error && !err.message.startsWith("{")
      ? err.message
      : "Online-Speichern fehlgeschlagen.";
  } finally {
    cloudPlayerBusy = false;
    setFileBusy(false);
  }
});

function csvDelimiter(text) {
  let quoted = false;
  let commas = 0;
  let semicolons = 0;
  let content = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      content = true;
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted && (char === "\n" || char === "\r")) {
      if (content) break;
    } else if (!quoted && char === ",") {
      commas++;
      content = true;
    } else if (!quoted && char === ";") {
      semicolons++;
      content = true;
    } else if (!/\s/.test(char)) {
      content = true;
    }
  }
  if (commas === semicolons) throw new Error("Bitte zwei Spalten mit Semikolon oder Komma trennen.");
  return commas > semicolons ? "," : ";";
}

function parseVocabularyCsv(text) {
  text = text.replace(/^\uFEFF/, "");
  const delimiter = csvDelimiter(text);
  const rows = [];
  let fields = [];
  let value = "";
  let quoted = false;
  let closed = false;
  let line = 1;
  let rowLine = 1;

  function finishRow() {
    fields.push(value);
    if (fields.length !== 1 || fields[0].trim()) rows.push({ line: rowLine, fields });
    fields = [];
    value = "";
    closed = false;
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"') {
      if (text[i + 1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (!quoted && char === delimiter) {
      fields.push(value);
      value = "";
      closed = false;
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      if (quoted) value += "\n";
      else finishRow();
      line++;
      if (!quoted) rowLine = line;
    } else if (!quoted && char === '"') {
      if (closed || value.trim()) throw new Error(`Zeile ${line}: Anführungszeichen an unerwarteter Stelle.`);
      value = "";
      quoted = true;
    } else if (closed) {
      if (!/\s/.test(char)) throw new Error(`Zeile ${line}: Unerwartetes Zeichen nach Anführungszeichen.`);
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error(`Zeile ${rowLine}: Anführungszeichen nicht geschlossen.`);
  if (fields.length || value || closed) finishRow();

  let swappedColumns = false;
  if (rows.length && rows[0].fields.length === 2) {
    const header = rows[0].fields.map(field => field.trim().toLocaleLowerCase());
    if (DE_CSV_HEADERS.has(header[0]) && EN_CSV_HEADERS.has(header[1])) {
      rows.shift();
    } else if (EN_CSV_HEADERS.has(header[0]) && DE_CSV_HEADERS.has(header[1])) {
      rows.shift();
      swappedColumns = true;
      rows.forEach(row => {
        if (row.fields.length === 2) {
          row.fields = [row.fields[1], row.fields[0]];
        }
      });
    }
  }
  if (!rows.length) throw new Error("Die Datei enthält keine Vokabeln.");
  rows.swappedColumns = swappedColumns;
  return rows;
}

csvImportButton.addEventListener("click", () => csvFile.click());
csvFile.addEventListener("change", async () => {
  const file = csvFile.files[0];
  const playerSync = window.CloudPlayerSync;
  const activeProfile = profileForName(selectedName);
  if (!file) return;
  csvFile.value = "";
  if (!activeProfile) {
    wordStatus.textContent = "Bitte wähle zuerst ein Spielerprofil aus.";
    return;
  }
  if (!playerSync) {
    wordStatus.textContent = "Online-Synchronisation ist noch nicht bereit.";
    return;
  }
  cloudPlayerBusy = true;
  setFileBusy(true);
  wordStatus.textContent = "CSV-Datei wird geprüft und online hochgeladen …";
  try {
    const bytes = await file.arrayBuffer();
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (error) {
      if (error instanceof TypeError) throw new Error("Die Datei muss UTF-8-kodiert sein.");
      throw error;
    }
    const rows = parseVocabularyCsv(text);
    const existingEnglish = appData.words.map(word => word.english.trim().toLocaleLowerCase());
    const entries = [];
    let headerSkipped = 0;
    rows.forEach((row) => {
      if (row.fields.length !== 2) throw new Error(`Zeile ${row.line}: Genau zwei Spalten sind erforderlich.`);
      const [german, english] = row.fields.map(field => field.trim());
      if (!german || !english) throw new Error(`Zeile ${row.line}: Beide Übersetzungen sind erforderlich.`);
      if (isVocabularyHeaderPair(german, english)) {
        headerSkipped++;
        return;
      }
      if (german.length > 60 || english.length > 60 || german.includes("\n") || english.includes("\n")) {
        throw new Error(`Zeile ${row.line}: Übersetzungen müssen einzeilig und höchstens 60 Zeichen lang sein.`);
      }
      entries.push({ german, english });
    });
    const result = await playerSync.importPlayerWords(activeProfile.name, entries, existingEnglish);
    const totalSkipped = result.skipped + headerSkipped;
    const swapNote = rows.swappedColumns ? " (Spalten Englisch;Deutsch automatisch gedreht.)" : "";
    wordStatus.textContent = `${result.added} Vokabel${result.added === 1 ? "" : "n"} online importiert; ${totalSkipped} Duplikat${totalSkipped === 1 ? "" : "e"} übersprungen.${swapNote}`;
  } catch (error) {
    wordStatus.textContent = `CSV-Import fehlgeschlagen: ${error instanceof Error && !error.message.startsWith("{") ? error.message : "Online-Import fehlgeschlagen."} Keine Vokabeln wurden importiert.`;
  } finally {
    cloudPlayerBusy = false;
    setFileBusy(false);
  }
});

function recordAnswer(id, correct, run) {
  const playerName = run && run.name ? run.name.trim() : selectedName;
  if (!playerName || !id) return false;
  const previous = cloudPlayerStatsMap.get(id) || { id, right: 0, wrong: 0, category: "nochNicht", correctStreak: 0 };
  const stages = ["nochNicht", "soLala", "sicher"];
  const streak = correct ? (previous.correctStreak || 0) + 1 : 0;
  const change = correct ? (streak === 3 ? 1 : 0) : -1;
  const nextStage = Math.max(0, Math.min(stages.length - 1, stages.indexOf(wordCategory(previous)) + change));
  const nowIso = new Date().toISOString();
  const nextStat = {
    id,
    right: (previous.right || 0) + (correct ? 1 : 0),
    wrong: (previous.wrong || 0) + (correct ? 0 : 1),
    category: stages[nextStage],
    correctStreak: streak === 3 ? 0 : Math.min(2, streak),
    firstSeenAt: previous.firstSeenAt || nowIso,
    updatedAt: nowIso,
  };

  if (selectedName && nameKey(playerName) === nameKey(selectedName)) {
    cloudPlayerStatsMap.set(id, nextStat);
    cloudPlayerStats = [...cloudPlayerStatsMap.values()];
    appData.profiles = appData.profiles.map(p =>
      nameKey(p.name) === nameKey(playerName) ? { ...p, stats: cloudPlayerStats } : p
    );
  }

  const playerSync = window.CloudPlayerSync;
  if (playerSync) {
    playerSync.recordWordAnswer(playerName, id, correct, {
      right: previous.right || 0,
      wrong: previous.wrong || 0,
      category: wordCategory(previous),
      correctStreak: previous.correctStreak || 0,
    }).catch(() => {
      // Logged in Firebase bridge; gameplay stays uninterrupted.
    });
  }

  if (run && run.lifeQuarters === 0) {
    const highscores = highscoreEntries(run.name, run.score);
    saveAppData({ ...appData, highscores });
  }
  return true;
}

function submitCloudHighscore(game, name, score) {
  const bridge = window.CloudHighscores;
  const cleanScore = Math.trunc(Number(score) || 0);
  if (!bridge || !cloudUser || !name || cleanScore <= 0) return;
  const dedupeKey = `${cloudUser.uid}:${nameKey(name)}:${cleanScore}`;
  if (lastSubmittedCloud[game] === dedupeKey) return;
  lastSubmittedCloud[game] = dedupeKey;
  bridge.submitHighscore(game, name, cleanScore).catch(error => {
    lastSubmittedCloud[game] = "";
    const raw = error instanceof Error ? error.message : String(error);
    cloudErrorMessage = raw.startsWith("{")
      ? "Globaler Highscore konnte gerade nicht gespeichert werden."
      : raw || "Cloud-Speicherung fehlgeschlagen.";
    renderHighscores();
  });
}

function syncProfileBestToCloud() {
  if (!cloudUser) return;
  const targetName = selectedName || appData.name;
  const dungeonEntry = targetName
    ? appData.highscores.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...appData.highscores].sort((a, b) => b.score - a.score)[0];
  const underwaterList = appData.underwaterHighscores || [];
  const underwaterEntry = targetName
    ? underwaterList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...underwaterList].sort((a, b) => b.score - a.score)[0];
  const xenonList = appData.xenonHighscores || [];
  const xenonEntry = targetName
    ? xenonList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...xenonList].sort((a, b) => b.score - a.score)[0];
  const dragonList = appData.dragonHighscores || [];
  const dragonEntry = targetName
    ? dragonList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...dragonList].sort((a, b) => b.score - a.score)[0];
  const gtaList = appData.gtaHighscores || [];
  const gtaEntry = targetName
    ? gtaList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...gtaList].sort((a, b) => b.score - a.score)[0];
  const towerList = appData.towerHighscores || [];
  const towerEntry = targetName
    ? towerList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...towerList].sort((a, b) => b.score - a.score)[0];
  const pongList = appData.pongHighscores || [];
  const pongEntry = targetName
    ? pongList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...pongList].sort((a, b) => b.score - a.score)[0];
  const nfsList = appData.nfsHighscores || [];
  const nfsEntry = targetName
    ? nfsList.find(entry => nameKey(entry.name) === nameKey(targetName))
    : [...nfsList].sort((a, b) => b.score - a.score)[0];
  if (dungeonEntry && dungeonEntry.score > 0) {
    submitCloudHighscore("dungeon", dungeonEntry.name, dungeonEntry.score);
  }
  if (underwaterEntry && underwaterEntry.score > 0) {
    submitCloudHighscore("underwater", underwaterEntry.name, underwaterEntry.score);
  }
  if (xenonEntry && xenonEntry.score > 0) {
    submitCloudHighscore("xenon", xenonEntry.name, xenonEntry.score);
  }
  if (dragonEntry && dragonEntry.score > 0) {
    submitCloudHighscore("dragon", dragonEntry.name, dragonEntry.score);
  }
  if (gtaEntry && gtaEntry.score > 0) {
    submitCloudHighscore("gta", gtaEntry.name, gtaEntry.score);
  }
  if (towerEntry && towerEntry.score > 0) {
    submitCloudHighscore("tower", towerEntry.name, towerEntry.score);
  }
  if (pongEntry && pongEntry.score > 0) {
    submitCloudHighscore("pong", pongEntry.name, pongEntry.score);
  }
  if (nfsEntry && nfsEntry.score > 0) {
    submitCloudHighscore("nfs", nfsEntry.name, nfsEntry.score);
  }
}

function renderHighscores() {
  const isGlobal = highscoreScope === "global";
  if (highscoreScopeGlobal && highscoreScopeLocal) {
    highscoreScopeGlobal.classList.toggle("is-active", isGlobal);
    highscoreScopeGlobal.setAttribute("aria-selected", String(isGlobal));
    highscoreScopeLocal.classList.toggle("is-active", !isGlobal);
    highscoreScopeLocal.setAttribute("aria-selected", String(!isGlobal));
  }
  if (highscoreSubtitle) {
    highscoreSubtitle.textContent = isGlobal
      ? "Live-Bestenliste aller Spielerinnen und Spieler."
      : "Der beste Lauf pro Profilname in diesem Browser.";
  }
  if (cloudAuthStatus) {
    const bridge = window.CloudHighscores;
    if (cloudErrorMessage) {
      cloudAuthStatus.textContent = cloudErrorMessage;
    } else if (cloudUser) {
      cloudAuthStatus.textContent = "Global aktiv · Highscores werden automatisch gespeichert.";
    } else if (bridge && bridge.isAnonymousAuthDisabled && bridge.isAnonymousAuthDisabled()) {
      cloudAuthStatus.textContent = "Anonyme Anmeldung in der Firebase Console noch nicht aktiviert (lokale Highscores aktiv).";
    } else {
      cloudAuthStatus.textContent = "Globale Highscores werden geladen …";
    }
  }

  if (highscoreCleanupBtn) {
    const bridge = window.CloudHighscores;
    const isAdmin = Boolean(cloudUser && cloudUser.isAdmin);
    const dupeCount = isGlobal && bridge && typeof bridge.getDuplicateHighscoreCount === "function"
      ? bridge.getDuplicateHighscoreCount()
      : 0;
    highscoreCleanupBtn.hidden = !isAdmin || dupeCount === 0;
    highscoreCleanupBtn.disabled = cloudBaseBusy;
    highscoreCleanupBtn.textContent = `Alte Duplikate in DB bereinigen (${dupeCount})`;
  }

  function bestEntriesPerPlayer(entries) {
    const sorted = [...(entries || [])].sort((a, b) => b.score - a.score || String(a.date || "").localeCompare(String(b.date || "")));
    const seenNames = new Set();
    const ranked = [];
    for (const entry of sorted) {
      const key = nameKey(entry.name || "");
      if (!key || seenNames.has(key)) continue;
      seenNames.add(key);
      ranked.push(entry);
    }
    return ranked;
  }

  function computeMasterHighscores(dungeonList, underwaterList, xenonList, dragonList, gtaList, towerList, pongList, nfsList) {
    const dRanked = bestEntriesPerPlayer(dungeonList);
    const uRanked = bestEntriesPerPlayer(underwaterList);
    const xRanked = bestEntriesPerPlayer(xenonList);
    const drRanked = bestEntriesPerPlayer(dragonList);
    const gRanked = bestEntriesPerPlayer(gtaList);
    const tRanked = bestEntriesPerPlayer(towerList);
    const pRanked = bestEntriesPerPlayer(pongList);
    const nRanked = bestEntriesPerPlayer(nfsList);

    const maxDungeon = dRanked.length ? dRanked[0].score : 0;
    const maxUnderwater = uRanked.length ? uRanked[0].score : 0;
    const maxXenon = xRanked.length ? xRanked[0].score : 0;
    const maxDragon = drRanked.length ? drRanked[0].score : 0;
    const maxGta = gRanked.length ? gRanked[0].score : 0;
    const maxTower = tRanked.length ? tRanked[0].score : 0;
    const maxPong = pRanked.length ? pRanked[0].score : 0;
    const maxNfs = nRanked.length ? nRanked[0].score : 0;
    const highestAllGames = Math.max(maxDungeon, maxUnderwater, maxXenon, maxDragon, maxGta, maxTower, maxPong, maxNfs);
    if (highestAllGames <= 0) return [];

    const byPlayer = new Map();
    const register = (list, gameKey) => {
      for (const entry of list) {
        const key = nameKey(entry.name || "");
        if (!key) continue;
        let rec = byPlayer.get(key);
        if (!rec) {
          rec = {
            name: entry.name,
            ownerUid: entry.ownerUid || "",
            date: entry.date || "",
            dungeon: 0,
            underwater: 0,
            xenon: 0,
            dragon: 0,
            gta: 0,
            tower: 0,
            pong: 0,
            nfs: 0,
          };
          byPlayer.set(key, rec);
        }
        if (!rec.ownerUid && entry.ownerUid) rec.ownerUid = entry.ownerUid;
        if (entry.date && (!rec.date || entry.date < rec.date)) rec.date = entry.date;
        rec[gameKey] = Math.max(rec[gameKey], entry.score || 0);
      }
    };

    register(dRanked, "dungeon");
    register(uRanked, "underwater");
    register(xRanked, "xenon");
    register(drRanked, "dragon");
    register(gRanked, "gta");
    register(tRanked, "tower");
    register(pRanked, "pong");
    register(nRanked, "nfs");

    const results = [];
    for (const rec of byPlayer.values()) {
      const nD = maxDungeon > 0 ? rec.dungeon / maxDungeon : 0;
      const nU = maxUnderwater > 0 ? rec.underwater / maxUnderwater : 0;
      const nX = maxXenon > 0 ? rec.xenon / maxXenon : 0;
      const nDr = maxDragon > 0 ? rec.dragon / maxDragon : 0;
      const nG = maxGta > 0 ? rec.gta / maxGta : 0;
      const nT = maxTower > 0 ? rec.tower / maxTower : 0;
      const nP = maxPong > 0 ? rec.pong / maxPong : 0;
      const nN = maxNfs > 0 ? rec.nfs / maxNfs : 0;
      const masterScore = Math.round((nD + nU + nX + nDr + nG + nT + nP + nN) * highestAllGames);
      if (masterScore <= 0) continue;
      results.push({
        name: rec.name,
        ownerUid: rec.ownerUid,
        date: rec.date,
        score: masterScore,
        dungeon: rec.dungeon,
        underwater: rec.underwater,
        xenon: rec.xenon,
        dragon: rec.dragon,
        gta: rec.gta,
        tower: rec.tower,
        pong: rec.pong,
        nfs: rec.nfs,
        pctD: Math.round(nD * 100),
        pctU: Math.round(nU * 100),
        pctX: Math.round(nX * 100),
        pctDr: Math.round(nDr * 100),
        pctG: Math.round(nG * 100),
        pctT: Math.round(nT * 100),
        pctP: Math.round(nP * 100),
        pctN: Math.round(nN * 100),
        highestAllGames,
      });
    }

    results.sort((a, b) => b.score - a.score || String(a.date || "").localeCompare(String(b.date || "")));
    return results;
  }

  function renderHighscoreRows(listElement, emptyElement, entries, defaultEmptyText) {
    listElement.replaceChildren();
    const ranked = bestEntriesPerPlayer(entries);
    emptyElement.textContent = isGlobal && !cloudLoaded && !cloudErrorMessage
      ? "Globale Bestenliste wird geladen …"
      : defaultEmptyText;
    emptyElement.hidden = ranked.length > 0;
    ranked.forEach(entry => {
      const row = document.createElement("li");
      const isSelf = isGlobal && (
        (cloudUser && entry.ownerUid === cloudUser.uid) ||
        (selectedName && nameKey(entry.name) === nameKey(selectedName))
      );
      if (isSelf) {
        row.className = "highscore-self";
      }
      const name = document.createElement("span");
      const score = document.createElement("strong");
      name.textContent = isSelf ? `${entry.name} (Du)` : entry.name;
      score.textContent = `${entry.score} ✦`;
      row.append(name, score);
      listElement.append(row);
    });
  }

  function renderMasterHighscoreRows(entries) {
    if (!masterHighscoreList || !masterHighscoreEmpty) return;
    masterHighscoreList.replaceChildren();
    masterHighscoreEmpty.textContent = isGlobal && !cloudLoaded && !cloudErrorMessage
      ? "Globale Bestenliste wird geladen …"
      : "Noch keine Einträge. Spiele eine Runde, um in den Master Highscore einzuziehen!";
    masterHighscoreEmpty.hidden = entries.length > 0;

    entries.forEach(entry => {
      const row = document.createElement("li");
      const isSelf = isGlobal && (
        (cloudUser && entry.ownerUid === cloudUser.uid) ||
        (selectedName && nameKey(entry.name) === nameKey(selectedName))
      );
      if (isSelf) {
        row.className = "highscore-self";
      }
      row.title = `Dungeon: ${entry.dungeon} (${entry.pctD}%) · U-Boot: ${entry.underwater} (${entry.pctU}%) · Xenon: ${entry.xenon} (${entry.pctX}%) · Drache: ${entry.dragon} (${entry.pctDr}%) · Neon-City: ${entry.gta} (${entry.pctG}%) · Wortburg: ${entry.tower} (${entry.pctT}%) · Retro-Pong: ${entry.pong} (${entry.pctP}%) · Midnight 3D: ${entry.nfs} (${entry.pctN}%) · Höchstwert: ${entry.highestAllGames}`;

      const rowInner = document.createElement("div");
      rowInner.className = "highscore-master-row";
      const nameWrap = document.createElement("span");
      nameWrap.className = "highscore-master-name";
      const nameText = document.createElement("span");
      nameText.textContent = isSelf ? `${entry.name} (Du)` : entry.name;
      const meta = document.createElement("small");
      meta.className = "highscore-master-meta";
      meta.textContent = `D ${entry.pctD}% · U ${entry.pctU}% · X ${entry.pctX}% · Dr ${entry.pctDr}% · G ${entry.pctG}% · T ${entry.pctT}% · P ${entry.pctP}% · N ${entry.pctN}%`;
      nameWrap.append(nameText, meta);

      const score = document.createElement("strong");
      score.textContent = `${entry.score.toLocaleString("de-DE")} ★`;
      rowInner.append(nameWrap, score);
      row.append(rowInner);
      masterHighscoreList.append(row);
    });
  }

  const dungeonEntries = isGlobal ? cloudHighscores.dungeon : appData.highscores;
  const underwaterEntries = isGlobal ? cloudHighscores.underwater : appData.underwaterHighscores;
  const xenonEntries = isGlobal ? cloudHighscores.xenon : appData.xenonHighscores;
  const dragonEntries = isGlobal ? (cloudHighscores.dragon || []) : (appData.dragonHighscores || []);
  const gtaEntries = isGlobal ? (cloudHighscores.gta || []) : (appData.gtaHighscores || []);
  const towerEntries = isGlobal ? (cloudHighscores.tower || []) : (appData.towerHighscores || []);
  const pongEntries = isGlobal ? (cloudHighscores.pong || []) : (appData.pongHighscores || []);
  const nfsEntries = isGlobal ? (cloudHighscores.nfs || []) : (appData.nfsHighscores || []);
  renderMasterHighscoreRows(computeMasterHighscores(dungeonEntries, underwaterEntries, xenonEntries, dragonEntries, gtaEntries, towerEntries, pongEntries, nfsEntries));
  renderHighscoreRows(highscoreList, highscoreEmpty, dungeonEntries, "Noch keine Einträge. Starte deinen ersten Lauf!");
  renderHighscoreRows(underwaterHighscoreList, underwaterHighscoreEmpty, underwaterEntries, "Noch keine Einträge. Starte deine erste Tauchfahrt!");
  if (xenonHighscoreList && xenonHighscoreEmpty) {
    renderHighscoreRows(xenonHighscoreList, xenonHighscoreEmpty, xenonEntries, "Noch keine Einträge. Starte deinen ersten Raumflug!");
  }
  if (dragonHighscoreList && dragonHighscoreEmpty) {
    renderHighscoreRows(dragonHighscoreList, dragonHighscoreEmpty, dragonEntries, "Noch keine Einträge. Schwing dich in die Lüfte!");
  }
  if (gtaHighscoreList && gtaHighscoreEmpty) {
    renderHighscoreRows(gtaHighscoreList, gtaHighscoreEmpty, gtaEntries, "Noch keine Einträge. Starte deine erste Stadtfahrt!");
  }
  if (towerHighscoreList && towerHighscoreEmpty) {
    renderHighscoreRows(towerHighscoreList, towerHighscoreEmpty, towerEntries, "Noch keine Einträge. Verteidige die Wortburg!");
  }
  if (pongHighscoreList && pongHighscoreEmpty) {
    renderHighscoreRows(pongHighscoreList, pongHighscoreEmpty, pongEntries, "Noch keine Einträge. Starte dein erstes Retro-Match!");
  }
  if (nfsHighscoreList && nfsHighscoreEmpty) {
    renderHighscoreRows(nfsHighscoreList, nfsHighscoreEmpty, nfsEntries, "Noch keine Einträge. Starte dein erstes 3D-Nachtrennen!");
  }
}

function missingStarterWordsForCloud() {
  const normalized = normalizeBaseWordList(cloudBaseWords);
  const existingEnglish = new Set(normalized.map(w => w.english.trim().toLocaleLowerCase()));
  return defaultStarterWordObjects().filter(w => !existingEnglish.has(w.english.trim().toLocaleLowerCase()));
}

function renderBaseVocabulary() {
  const isLearning = vocabScope === "learning";
  if (vocabScopeLearning && vocabScopeBase) {
    vocabScopeLearning.classList.toggle("is-active", isLearning);
    vocabScopeLearning.setAttribute("aria-selected", String(isLearning));
    vocabScopeBase.classList.toggle("is-active", !isLearning);
    vocabScopeBase.setAttribute("aria-selected", String(!isLearning));
  }
  if (vocabLearningPane) vocabLearningPane.hidden = !isLearning;
  if (vocabBasePane) vocabBasePane.hidden = isLearning;
  if (!baseAdminStatus || !baseWordList) return;

  const isAdmin = Boolean(cloudUser && cloudUser.isAdmin);
  const missingStarter = missingStarterWordsForCloud();
  const repairPlan = computeBaseVocabularyRepairPlan(cloudBaseWords);
  const needsRepair = cloudBaseLoaded && repairPlan.deleteIds.length > 0;
  if (baseWordEditor) {
    baseWordEditor.hidden = !isAdmin;
    baseWordEditor.disabled = cloudBaseBusy;
  }
  if (baseRepairBtn) {
    baseRepairBtn.hidden = !isAdmin || !needsRepair;
    baseRepairBtn.disabled = cloudBaseBusy;
    if (repairPlan.swappedCount > 0 && repairPlan.removedOnlyCount > 0) {
      baseRepairBtn.textContent = `Basiswortschatz reparieren (${repairPlan.swappedCount} tauschen, ${repairPlan.removedOnlyCount} entfernen)`;
    } else if (repairPlan.swappedCount > 0) {
      baseRepairBtn.textContent = `Vertauschte Vokabeln reparieren (${repairPlan.swappedCount})`;
    } else {
      baseRepairBtn.textContent = `Fehlerhafte Einträge entfernen (${repairPlan.removedOnlyCount})`;
    }
  }
  if (baseSeedBtn) {
    baseSeedBtn.hidden = !isAdmin || missingStarter.length === 0;
    baseSeedBtn.disabled = cloudBaseBusy;
    baseSeedBtn.textContent = cloudBaseWords.length === 0
      ? `Startwortschatz hochladen (${missingStarter.length})`
      : `Fehlende Startvokabeln ergänzen (${missingStarter.length})`;
  }
  if (baseAuthBtn) {
    baseAuthBtn.hidden = false;
    baseAuthBtn.disabled = cloudAuthBusy || !window.CloudHighscores;
    if (isAdmin) {
      baseAuthBtn.textContent = cloudAuthBusy ? "Bitte warten …" : "Abmelden";
    } else if (cloudUser && !cloudUser.isAnonymous) {
      baseAuthBtn.textContent = cloudAuthBusy ? "Bitte warten …" : "Konto wechseln / Abmelden";
    } else {
      baseAuthBtn.textContent = cloudAuthBusy ? "Anmeldung …" : "Admin-Anmeldung (Google)";
    }
  }

  if (cloudBaseError) {
    baseAdminStatus.textContent = cloudBaseError;
  } else if (!cloudBaseLoaded) {
    baseAdminStatus.textContent = "Zentraler Basiswortschatz wird aus Firestore geladen …";
  } else if (isAdmin && needsRepair) {
    baseAdminStatus.textContent = `Admin aktiv · ${repairPlan.deleteIds.length} fehlerhafte Import-Einträge erkannt (${repairPlan.swappedCount} vertauscht, ${repairPlan.removedOnlyCount} doppelt/Kopfzeile) – jetzt mit 1 Klick reparierbar.`;
  } else if (isAdmin) {
    baseAdminStatus.textContent = `Admin aktiv · ${cloudBaseWords.length} Basisvokabel${cloudBaseWords.length === 1 ? "" : "n"} online gespeichert.`;
  } else if (cloudBaseWords.length === 0) {
    baseAdminStatus.textContent = "Online-Basiswortschatz ist noch leer – aktuell wird der lokale Standard-Wortschatz genutzt.";
  } else if (needsRepair) {
    baseAdminStatus.textContent = `Online aktiv · ${repairPlan.deleteIds.length} vertauschte Import-Einträge erkannt (im Spiel bereits geschützt – als Admin anmelden, um sie dauerhaft zu reparieren).`;
  } else {
    baseAdminStatus.textContent = `Online aktiv · ${cloudBaseWords.length} zentrale Basisvokabeln (nur Admin darf bearbeiten).`;
  }

  baseWordList.replaceChildren();
  const displayList = cloudBaseLoaded && cloudBaseWords.length > 0
    ? cloudBaseWords
    : defaultStarterWordObjects();

  if (!displayList.length) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Noch keine Basisvokabeln gespeichert.";
    baseWordList.append(empty);
    return;
  }

  displayList.forEach(word => {
    const canEditOnline = isAdmin && cloudBaseLoaded && cloudBaseWords.some(item => item.id === word.id);
    const row = document.createElement(canEditOnline ? "form" : "div");
    row.className = "word-row";
    const fields = document.createElement("div");
    fields.className = "word-fields";

    if (canEditOnline) {
      const german = document.createElement("input");
      german.value = word.german;
      german.maxLength = 60;
      german.required = true;
      german.setAttribute("aria-label", `Basis Deutsch: ${word.german}`);
      const english = document.createElement("input");
      english.value = word.english;
      english.maxLength = 60;
      english.required = true;
      english.setAttribute("aria-label", `Basis Englisch: ${word.english}`);
      fields.append(german, english);

      const actions = document.createElement("div");
      actions.className = "word-actions";
      const save = document.createElement("button");
      save.type = "submit";
      save.textContent = "SPEICHERN";
      save.disabled = cloudBaseBusy;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "✕";
      remove.disabled = cloudBaseBusy;
      actions.append(save, remove);
      row.append(fields, actions);

      row.addEventListener("submit", async event => {
        event.preventDefault();
        const vocabApi = window.CloudVocabulary;
        if (!vocabApi || cloudBaseBusy) return;
        const newGerman = german.value.trim();
        const newEnglish = english.value.trim();
        const error = validateBaseWord(newGerman, newEnglish, word.id);
        if (error) { baseWordStatus.textContent = error; return; }
        cloudBaseBusy = true;
        renderBaseVocabulary();
        try {
          await vocabApi.updateBaseWord(word.id, newGerman, newEnglish);
          baseWordStatus.textContent = "Basisvokabel online aktualisiert.";
        } catch (err) {
          baseWordStatus.textContent = err instanceof Error ? err.message : "Aktualisieren fehlgeschlagen.";
        } finally {
          cloudBaseBusy = false;
          renderBaseVocabulary();
        }
      });

      remove.addEventListener("click", async () => {
        const vocabApi = window.CloudVocabulary;
        if (!vocabApi || cloudBaseBusy) return;
        if (cloudBaseWords.length <= 2) {
          baseWordStatus.textContent = "Mindestens zwei Basisvokabeln sollten online bleiben.";
          return;
        }
        if (!window.confirm(`Basisvokabel „${word.german}“ wirklich für alle Nutzer entfernen?`)) return;
        cloudBaseBusy = true;
        renderBaseVocabulary();
        try {
          await vocabApi.deleteBaseWord(word.id);
          baseWordStatus.textContent = "Basisvokabel online entfernt.";
        } catch (err) {
          baseWordStatus.textContent = err instanceof Error ? err.message : "Entfernen fehlgeschlagen.";
        } finally {
          cloudBaseBusy = false;
          renderBaseVocabulary();
        }
      });
    } else {
      const deSpan = document.createElement("span");
      deSpan.className = "word-readonly-text";
      deSpan.textContent = word.german;
      const enSpan = document.createElement("span");
      enSpan.className = "word-readonly-text word-readonly-text-en";
      enSpan.textContent = word.english;
      fields.append(deSpan, enSpan);
      const origin = document.createElement("span");
      origin.className = "word-origin";
      const statusLabel = cloudBaseLoaded && cloudBaseWords.length > 0 ? "Online" : "Standard";
      origin.textContent = `${statusLabel} · ${formatGermanDate(wordDateKey(word))}`;
      row.append(fields, origin);
    }

    baseWordList.append(row);
  });
}

function syncCachedBaseWords(words) {
  cloudBaseWords = words;
  cloudBaseLoaded = true;
  cloudBaseError = "";
  const compact = words.map(w => ({ id: w.id, german: w.german, english: w.english, createdAt: inferWordCreatedAt(w) }));
  const nextWords = rebuildEffectiveWords(cloudPlayerWords, { ...appData, baseWordsCache: compact });
  appData = { ...appData, baseWordsCache: compact, words: nextWords };
}

function syncActiveProfileSubscription() {
  const playerSync = window.CloudPlayerSync;
  const active = profileForName(selectedName);
  const targetName = active ? active.name : "";
  if (nameKey(targetName) === nameKey(subscribedProfileName) && (unsubscribeActiveProfile || !targetName)) {
    return;
  }
  if (unsubscribeActiveProfile) {
    unsubscribeActiveProfile();
    unsubscribeActiveProfile = null;
  }
  subscribedProfileName = targetName;
  cloudPlayerWords = [];
  cloudPlayerWordsLoaded = false;
  cloudPlayerStats = [];
  cloudPlayerStatsMap = new Map();
  appData = { ...appData, words: rebuildEffectiveWords(cloudPlayerWords, appData) };

  if (!targetName || !playerSync) {
    renderMenu();
    return;
  }

  unsubscribeActiveProfile = playerSync.subscribeProfileData(
    targetName,
    words => {
      if (nameKey(subscribedProfileName) !== nameKey(targetName)) return;
      cloudPlayerWords = words;
      cloudPlayerWordsLoaded = true;
      cloudProfileSyncError = "";
      appData = { ...appData, words: rebuildEffectiveWords(cloudPlayerWords, appData) };
      renderMenu();
    },
    stats => {
      if (nameKey(subscribedProfileName) !== nameKey(targetName)) return;
      cloudPlayerStats = stats;
      cloudPlayerStatsMap = new Map(stats.map(item => [item.id, item]));
      cloudProfileSyncError = "";
      appData.profiles = appData.profiles.map(p =>
        nameKey(p.name) === nameKey(targetName) ? { ...p, stats } : p
      );
      renderMenu();
    },
    message => {
      if (nameKey(subscribedProfileName) !== nameKey(targetName)) return;
      cloudProfileSyncError = message;
      renderMenu();
    }
  );
}

async function runLegacyLocalMigrationIfNeeded() {
  const playerSync = window.CloudPlayerSync;
  if (!playerSync || !legacyLocalSnapshot || hasCompletedCloudMigration || legacyMigrationRunning) {
    return;
  }
  legacyMigrationRunning = true;
  try {
    const profilesToMigrate = legacyLocalSnapshot.profiles.length > 0
      ? legacyLocalSnapshot.profiles
      : [{ name: (appData.name || "").trim() || "Spieler", stats: [] }];
    const result = await playerSync.migrateLegacyLocalData(profilesToMigrate, legacyLocalSnapshot.localWords);
    hasCompletedCloudMigration = true;
    legacyLocalSnapshot = null;
    try {
      localStorage.setItem(CLOUD_MIGRATED_KEY, "1");
    } catch {
      /* ignore */
    }
    saveAppData({ ...appData, localWords: [] });
    if (result.profiles > 0 || result.words > 0 || result.stats > 0) {
      profileStatus.textContent = `Bisherige lokale Daten wurden automatisch online übertragen (${result.profiles} Profil${result.profiles === 1 ? "" : "e"}, ${result.words} Vokabel${result.words === 1 ? "" : "n"}, ${result.stats} Lernstände).`;
    }
  } catch {
    // Keep legacyLocalSnapshot intact so migration retries on next session.
  } finally {
    legacyMigrationRunning = false;
  }
}

function attachCloudBridge() {
  const bridge = window.CloudHighscores;
  const vocabBridge = window.CloudVocabulary;
  const playerSync = window.CloudPlayerSync;
  if (!bridge || cloudBridgeAttached) return;
  cloudBridgeAttached = true;
  cloudUser = bridge.getUser();
  cloudHighscores = bridge.getCachedHighscores();

  bridge.onAuthChange(user => {
    cloudUser = user;
    cloudErrorMessage = "";
    if (user) {
      syncProfileBestToCloud();
      void runLegacyLocalMigrationIfNeeded();
    }
    renderHighscores();
    renderBaseVocabulary();
  });

  bridge.subscribeHighscores(
    data => {
      cloudHighscores = data;
      cloudLoaded = true;
      cloudErrorMessage = "";
      renderHighscores();
    },
    message => {
      cloudLoaded = true;
      cloudErrorMessage = message;
      renderHighscores();
    }
  );

  if (vocabBridge) {
    const initialBase = vocabBridge.getCachedWords();
    if (initialBase.length > 0) {
      syncCachedBaseWords(initialBase);
    }
    vocabBridge.subscribeBaseWords(
      words => {
        syncCachedBaseWords(words);
        renderMenu();
      },
      message => {
        cloudBaseLoaded = true;
        cloudBaseError = message;
        renderBaseVocabulary();
      }
    );
  }

  if (playerSync) {
    playerSync.subscribeProfiles(
      profiles => {
        cloudProfiles = profiles;
        cloudProfilesLoaded = true;
        cloudProfileSyncError = "";
        appData.profiles = profiles.map(p => ({
          id: p.id,
          name: p.name,
          createdAt: p.createdAt,
          stats: nameKey(p.name) === nameKey(selectedName) ? cloudPlayerStats : [],
        }));
        const matched = profileForName(selectedName) || profileForName(appData.name);
        if (matched) {
          selectedName = matched.name;
        } else if (!legacyLocalSnapshot) {
          selectedName = "";
        }
        syncActiveProfileSubscription();
        renderMenu();
        void runLegacyLocalMigrationIfNeeded();
      },
      message => {
        cloudProfilesLoaded = true;
        cloudProfileSyncError = message;
        renderMenu();
      }
    );
  }

  renderHighscores();
  renderBaseVocabulary();
  renderMenu();
}

if (highscoreScopeGlobal) {
  highscoreScopeGlobal.addEventListener("click", () => {
    highscoreScope = "global";
    renderHighscores();
  });
}
if (highscoreScopeLocal) {
  highscoreScopeLocal.addEventListener("click", () => {
    highscoreScope = "local";
    renderHighscores();
  });
}
if (highscoreCleanupBtn) {
  highscoreCleanupBtn.addEventListener("click", async () => {
    const bridge = window.CloudHighscores;
    if (!bridge || typeof bridge.cleanupDuplicateHighscores !== "function" || cloudBaseBusy) return;
    cloudBaseBusy = true;
    renderHighscores();
    try {
      const res = await bridge.cleanupDuplicateHighscores();
      cloudErrorMessage = `Highscores bereinigt: ${res.migrated} eindeutige Bestwerte gesichert, ${res.deleted} alte Duplikate entfernt.`;
    } catch (error) {
      cloudErrorMessage = error instanceof Error ? error.message : "Bereinigung fehlgeschlagen.";
    } finally {
      cloudBaseBusy = false;
      renderHighscores();
    }
  });
}
if (vocabDateFrom && vocabDateTo) {
  const handleDateSlider = (changed, persist) => {
    const dates = availableImportDates(appData.words);
    if (!dates.length) return;
    let fromIdx = Number.parseInt(vocabDateFrom.value, 10) || 0;
    let toIdx = Number.parseInt(vocabDateTo.value, 10) || 0;
    if (changed === "from" && fromIdx > toIdx) {
      toIdx = fromIdx;
      vocabDateTo.value = String(toIdx);
    } else if (changed === "to" && toIdx < fromIdx) {
      fromIdx = toIdx;
      vocabDateFrom.value = String(fromIdx);
    }
    setVocabDateFilterRange(dates[fromIdx], dates[toIdx], persist);
    renderMenu();
  };
  vocabDateFrom.addEventListener("input", () => handleDateSlider("from", false));
  vocabDateFrom.addEventListener("change", () => handleDateSlider("from", true));
  vocabDateTo.addEventListener("input", () => handleDateSlider("to", false));
  vocabDateTo.addEventListener("change", () => handleDateSlider("to", true));
}
if (vocabDateReset) {
  vocabDateReset.addEventListener("click", () => {
    setVocabDateFilterRange(null, null, true);
    renderMenu();
  });
}
if (vocabScopeLearning) {
  vocabScopeLearning.addEventListener("click", () => {
    vocabScope = "learning";
    renderBaseVocabulary();
  });
}
if (vocabScopeBase) {
  vocabScopeBase.addEventListener("click", () => {
    vocabScope = "base";
    renderBaseVocabulary();
  });
}
async function toggleCloudAuth() {
  const bridge = window.CloudHighscores;
  if (!bridge || cloudAuthBusy) return;
  cloudAuthBusy = true;
  cloudErrorMessage = "";
  renderHighscores();
  renderBaseVocabulary();
  try {
    if (cloudUser && !cloudUser.isAnonymous) {
      await bridge.signOutUser();
    } else {
      await bridge.signIn();
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Google-Anmeldung fehlgeschlagen.";
    cloudErrorMessage = msg;
    if (baseWordStatus) baseWordStatus.textContent = msg;
  } finally {
    cloudAuthBusy = false;
    renderHighscores();
    renderBaseVocabulary();
  }
}

if (baseAuthBtn) {
  baseAuthBtn.addEventListener("click", toggleCloudAuth);
}
if (baseRepairBtn) {
  baseRepairBtn.addEventListener("click", async () => {
    const vocabApi = window.CloudVocabulary;
    if (!vocabApi || !vocabApi.repairBaseWords || cloudBaseBusy) return;
    const plan = computeBaseVocabularyRepairPlan(cloudBaseWords);
    if (!plan.deleteIds.length) return;
    cloudBaseBusy = true;
    baseWordStatus.textContent = "Basiswortschatz wird in Firestore repariert …";
    renderBaseVocabulary();
    try {
      const creates = plan.replacements.map(({ id, german, english }) => ({ id, german, english }));
      await vocabApi.repairBaseWords(creates, plan.deleteIds);
      baseWordStatus.textContent = `Basiswortschatz repariert: ${plan.swappedCount} Vokabel${plan.swappedCount === 1 ? "" : "n"} korrigiert (Deutsch/Englisch getauscht) und ${plan.removedOnlyCount} doppelte/Kopfzeilen-Einträge entfernt.`;
    } catch (error) {
      baseWordStatus.textContent = error instanceof Error ? error.message : "Reparatur fehlgeschlagen.";
    } finally {
      cloudBaseBusy = false;
      renderBaseVocabulary();
    }
  });
}
if (baseSeedBtn) {
  baseSeedBtn.addEventListener("click", async () => {
    const vocabApi = window.CloudVocabulary;
    if (!vocabApi || cloudBaseBusy) return;
    const toUpload = missingStarterWordsForCloud();
    if (!toUpload.length) return;
    cloudBaseBusy = true;
    baseWordStatus.textContent = "Startwortschatz wird hochgeladen …";
    renderBaseVocabulary();
    try {
      const result = await vocabApi.importBaseWords(toUpload);
      baseWordStatus.textContent = `${result.added} Basisvokabeln online gespeichert (${result.skipped} bereits vorhanden).`;
    } catch (error) {
      baseWordStatus.textContent = error instanceof Error ? error.message : "Upload fehlgeschlagen.";
    } finally {
      cloudBaseBusy = false;
      renderBaseVocabulary();
    }
  });
}
if (baseWordForm) {
  baseWordForm.addEventListener("submit", async event => {
    event.preventDefault();
    const vocabApi = window.CloudVocabulary;
    if (!vocabApi || cloudBaseBusy) return;
    const german = baseGermanInput.value.trim();
    const english = baseEnglishInput.value.trim();
    const error = validateBaseWord(german, english);
    if (error) { baseWordStatus.textContent = error; return; }
    cloudBaseBusy = true;
    renderBaseVocabulary();
    try {
      await vocabApi.createBaseWord(german, english);
      baseWordForm.reset();
      baseWordStatus.textContent = "Basisvokabel online gespeichert.";
    } catch (err) {
      baseWordStatus.textContent = err instanceof Error ? err.message : "Speichern fehlgeschlagen.";
    } finally {
      cloudBaseBusy = false;
      renderBaseVocabulary();
    }
  });
}
if (baseCsvImportButton && baseCsvFile) {
  baseCsvImportButton.addEventListener("click", () => baseCsvFile.click());
  baseCsvFile.addEventListener("change", async () => {
    const file = baseCsvFile.files[0];
    const vocabApi = window.CloudVocabulary;
    if (!file || !vocabApi) return;
    baseCsvFile.value = "";
    cloudBaseBusy = true;
    baseWordStatus.textContent = "CSV wird für den Online-Basiswortschatz geprüft …";
    renderBaseVocabulary();
    try {
      const bytes = await file.arrayBuffer();
      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch (error) {
        if (error instanceof TypeError) throw new Error("Die Datei muss UTF-8-kodiert sein.");
        throw error;
      }
      const rows = parseVocabularyCsv(text);
      const entries = [];
      let headerSkipped = 0;
      rows.forEach(row => {
        if (row.fields.length !== 2) throw new Error(`Zeile ${row.line}: Genau zwei Spalten sind erforderlich.`);
        const [german, english] = row.fields.map(field => field.trim());
        if (!german || !english) throw new Error(`Zeile ${row.line}: Beide Übersetzungen sind erforderlich.`);
        if (isVocabularyHeaderPair(german, english)) {
          headerSkipped++;
          return;
        }
        if (german.length > 60 || english.length > 60 || german.includes("\n") || english.includes("\n")) {
          throw new Error(`Zeile ${row.line}: Übersetzungen müssen einzeilig und höchstens 60 Zeichen lang sein.`);
        }
        entries.push({ german, english });
      });
      const result = await vocabApi.importBaseWords(entries);
      const totalSkipped = result.skipped + headerSkipped;
      const swapNote = rows.swappedColumns ? " (Spalten Englisch;Deutsch automatisch gedreht.)" : "";
      baseWordStatus.textContent = `${result.added} Basisvokabeln online importiert; ${totalSkipped} Duplikate übersprungen.${swapNote}`;
    } catch (error) {
      baseWordStatus.textContent = `CSV-Import fehlgeschlagen: ${error instanceof Error ? error.message : String(error)}`;
    } finally {
      cloudBaseBusy = false;
      renderBaseVocabulary();
    }
  });
}

window.addEventListener("wortwelten:cloud-ready", attachCloudBridge);
attachCloudBridge();

function highscoreEntries(name, score) {
  submitCloudHighscore("dungeon", name, score);
  const existing = appData.highscores.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return appData.highscores;
  const highscores = appData.highscores.filter(entry => entry !== existing);
  highscores.push({ name, score, date: new Date().toISOString() });
  return highscores;
}

function saveUnderwaterHighscore(name, score) {
  submitCloudHighscore("underwater", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.underwaterHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const underwaterHighscores = list.filter(entry => entry !== existing);
  underwaterHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, underwaterHighscores });
}

function topUnderwaterHighscore() {
  const list = appData.underwaterHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.underwater || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function saveXenonHighscore(name, score) {
  submitCloudHighscore("xenon", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.xenonHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const xenonHighscores = list.filter(entry => entry !== existing);
  xenonHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, xenonHighscores });
}

function topXenonHighscore() {
  const list = appData.xenonHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.xenon || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function saveDragonHighscore(name, score) {
  submitCloudHighscore("dragon", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.dragonHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const dragonHighscores = list.filter(entry => entry !== existing);
  dragonHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, dragonHighscores });
}

function topDragonHighscore() {
  const list = appData.dragonHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.dragon || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function saveGtaHighscore(name, score) {
  submitCloudHighscore("gta", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.gtaHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const gtaHighscores = list.filter(entry => entry !== existing);
  gtaHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, gtaHighscores });
}

function topGtaHighscore() {
  const list = appData.gtaHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.gta || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function saveTowerHighscore(name, score) {
  submitCloudHighscore("tower", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.towerHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const towerHighscores = list.filter(entry => entry !== existing);
  towerHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, towerHighscores });
}

function topTowerHighscore() {
  const list = appData.towerHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.tower || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function savePongHighscore(name, score) {
  submitCloudHighscore("pong", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.pongHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const pongHighscores = list.filter(entry => entry !== existing);
  pongHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, pongHighscores });
}

function topPongHighscore() {
  const list = appData.pongHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.pong || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

function saveNfsHighscore(name, score) {
  submitCloudHighscore("nfs", name, score);
  if (!dataWritable || !name) return false;
  const list = appData.nfsHighscores || [];
  const existing = list.find(entry => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing && existing.score >= score) return true;
  const nfsHighscores = list.filter(entry => entry !== existing);
  nfsHighscores.push({ name, score, date: new Date().toISOString() });
  return saveAppData({ ...appData, nfsHighscores });
}

function topNfsHighscore() {
  const list = appData.nfsHighscores || [];
  const localBest = list.reduce((best, entry) => Math.max(best, entry.score), 0);
  if (cloudUser) {
    const ownCloud = (cloudHighscores.nfs || []).find(entry => entry.ownerUid === cloudUser.uid);
    if (ownCloud) return Math.max(localBest, ownCloud.score);
  }
  return localBest;
}

profileForm.addEventListener("submit", async event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const playerSync = window.CloudPlayerSync;
  if (!dataWritable || cloudPlayerBusy) return;
  if (!name) { profileStatus.textContent = "Bitte gib einen Namen ein."; return; }
  if (!playerSync) {
    profileStatus.textContent = "Online-Synchronisation wird noch initialisiert – bitte kurz warten.";
    return;
  }
  if (profileForName(name)) {
    profileStatus.textContent = "Ein Profil mit diesem Namen gibt es bereits.";
    return;
  }
  cloudPlayerBusy = true;
  setFileBusy(true);
  profileStatus.textContent = `Profil „${name}“ wird online angelegt …`;
  try {
    const created = await playerSync.ensureProfile(name);
    if (!profileForName(created.name)) {
      appData.profiles = [...appData.profiles, { id: created.id, name: created.name, createdAt: created.createdAt, stats: [] }]
        .sort((a, b) => a.name.localeCompare(b.name, "de"));
    }
    selectedName = created.name;
    saveAppData({ ...appData, name: created.name });
    nameInput.value = "";
    profileStatus.textContent = `Profil „${created.name}“ wurde online angelegt und ausgewählt.`;
    syncActiveProfileSubscription();
    renderMenu();
  } catch (err) {
    profileStatus.textContent = err instanceof Error && !err.message.startsWith("{")
      ? err.message
      : "Profil konnte online nicht angelegt werden.";
  } finally {
    cloudPlayerBusy = false;
    setFileBusy(false);
  }
});

profileSelect.addEventListener("change", () => {
  const profile = profileForName(profileSelect.value);
  const name = profile ? profile.name : "";
  saveAppData({ ...appData, name });
  selectedName = name;
  profileStatus.textContent = name
    ? `Profil „${name}“ ist ausgewählt (Online-Synchronisation aktiv).`
    : "Bitte ein Profil auswählen.";
  syncActiveProfileSubscription();
  renderMenu();
});

const WortweltenFullscreen = (() => {
  const coarseMedia = window.matchMedia("(pointer: coarse)");
  const anyCoarseMedia = window.matchMedia("(any-pointer: coarse)");
  let pseudoFullscreen = false;

  function isMobileDevice() {
    if (coarseMedia.matches) return true;
    const hasTouch = anyCoarseMedia.matches || "ontouchstart" in window || navigator.maxTouchPoints > 0;
    return hasTouch && Math.min(window.innerWidth, window.innerHeight) <= 1024;
  }

  function syncViewport() {
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (vh > 0) {
      document.documentElement.style.setProperty("--app-vh", `${Math.round(vh)}px`);
    }
    document.body.classList.toggle("is-touch-device", isMobileDevice());
    setFileBusy(lastFileBusy);
  }

  function nativeElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function canUseNative() {
    const el = document.documentElement;
    return Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (el.requestFullscreen || el.webkitRequestFullscreen)
    );
  }

  function isActive() {
    return Boolean(nativeElement()) || pseudoFullscreen;
  }

  function syncUi() {
    const active = isActive();
    syncViewport();
    document.body.classList.toggle("is-fullscreen", active);
    document.querySelectorAll("[data-fullscreen-toggle]").forEach(btn => {
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = active ? "✕ Vollbild" : "⛶ Vollbild";
    });
  }

  function lockOrientationIfMobile(mode = "landscape") {
    if (!isMobileDevice() || !mode) return;
    const target = mode === "portrait" ? "portrait" : "landscape";
    if (screen.orientation && typeof screen.orientation.lock === "function") {
      screen.orientation.lock(target).catch(() => {});
    }
  }

  function unlockOrientation() {
    if (screen.orientation && typeof screen.orientation.unlock === "function") {
      try {
        screen.orientation.unlock();
      } catch {
        /* ignore */
      }
    }
  }

  function enter(lockMode = false) {
    const orientationMode = lockMode === true ? "landscape" : (typeof lockMode === "string" ? lockMode : false);
    const el = document.documentElement;
    if (canUseNative()) {
      try {
        const promise = el.requestFullscreen
          ? el.requestFullscreen({ navigationUI: "hide" })
          : el.webkitRequestFullscreen();
        if (promise && typeof promise.then === "function") {
          promise
            .then(() => {
              pseudoFullscreen = false;
              if (orientationMode) lockOrientationIfMobile(orientationMode);
              syncUi();
            })
            .catch(() => {
              pseudoFullscreen = true;
              syncUi();
            });
        } else {
          if (orientationMode) lockOrientationIfMobile(orientationMode);
          syncUi();
        }
      } catch {
        pseudoFullscreen = true;
        syncUi();
      }
    } else {
      pseudoFullscreen = true;
      window.scrollTo(0, 1);
      syncUi();
    }
  }

  function exit() {
    pseudoFullscreen = false;
    unlockOrientation();
    const activeEl = nativeElement();
    if (activeEl) {
      try {
        const fn = document.exitFullscreen || document.webkitExitFullscreen;
        if (fn) {
          const p = fn.call(document);
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch {
        /* ignore */
      }
    }
    syncUi();
  }

  function toggle(lockMode = false) {
    if (isActive()) exit();
    else enter(lockMode);
  }

  function enterIfMobile(lockMode = "landscape") {
    if (!isMobileDevice()) return;
    if (!isActive()) enter(lockMode);
    else if (lockMode) lockOrientationIfMobile(lockMode === true ? "landscape" : lockMode);
  }

  document.addEventListener("fullscreenchange", () => {
    if (!nativeElement()) {
      pseudoFullscreen = false;
      unlockOrientation();
    }
    syncUi();
  });
  document.addEventListener("webkitfullscreenchange", () => {
    if (!nativeElement()) {
      pseudoFullscreen = false;
      unlockOrientation();
    }
    syncUi();
  });

  document.querySelectorAll("[data-fullscreen-toggle]").forEach(btn => {
    btn.addEventListener("click", () => {
      const mobileLock = isMobileDevice()
        ? (document.body.classList.contains("xn-playing") ? "portrait" : "landscape")
        : false;
      toggle(mobileLock);
    });
  });

  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", () => {
    syncViewport();
    setTimeout(syncViewport, 250);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewport);
  }

  syncUi();
  return { isMobileDevice, isActive, enter, exit, toggle, enterIfMobile, unlockOrientation, syncViewport };
})();
window.WortweltenFullscreen = WortweltenFullscreen;

startForm.addEventListener("submit", event => {
  event.preventDefault();
  const profile = profileForName(selectedName);
  if (!dataWritable || !profile || !isGameViewportPlayable("dungeon")) return;
  const name = profile.name;
  const run = { name, index: 0, score: 0, correctCount: 0, lifeQuarters: 30, lastWordId: null };
  const profiles = appData.profiles.map(item => item === profile ? { ...item, run: null } : item);
  if (!saveAppData({ ...appData, name, profiles })) return;
  WortweltenFullscreen.enterIfMobile(true);
  startScreen.hidden = true;
  underwaterShell.hidden = true;
  if (xenonShell) xenonShell.hidden = true;
  if (dragonShell) dragonShell.hidden = true;
  if (gtaShell) gtaShell.hidden = true;
  if (towerShell) towerShell.hidden = true;
  if (pongShell) pongShell.hidden = true;
  if (nfsShell) nfsShell.hidden = true;
  gameShell.hidden = false;
  belowGame.hidden = false;
  window.scrollTo(0, 0);
  WortweltenFullscreen.syncViewport();
  startGame(run);
  startMusicOnInteraction();
});

startUnderwaterButton.addEventListener("click", () => {
  const profile = profileForName(selectedName);
  if (!dataWritable || !profile || !window.UnderwaterGame || !isGameViewportPlayable("underwater")) return;
  const name = profile.name;
  if (!saveAppData({ ...appData, name })) return;
  WortweltenFullscreen.enterIfMobile(true);
  startScreen.hidden = true;
  gameShell.hidden = true;
  belowGame.hidden = true;
  if (xenonShell) xenonShell.hidden = true;
  if (dragonShell) dragonShell.hidden = true;
  if (gtaShell) gtaShell.hidden = true;
  if (towerShell) towerShell.hidden = true;
  if (pongShell) pongShell.hidden = true;
  if (nfsShell) nfsShell.hidden = true;
  underwaterShell.hidden = false;
  window.scrollTo(0, 0);
  WortweltenFullscreen.syncViewport();
  window.UnderwaterGame.open(name);
});

if (startXenonButton) {
  startXenonButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.XenonGame || !isGameViewportPlayable("xenon")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile("portrait");
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (dragonShell) dragonShell.hidden = true;
    if (gtaShell) gtaShell.hidden = true;
    if (towerShell) towerShell.hidden = true;
    if (pongShell) pongShell.hidden = true;
    if (nfsShell) nfsShell.hidden = true;
    if (xenonShell) xenonShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.XenonGame.open(name);
  });
}

if (startDragonButton) {
  startDragonButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.DragonGame || !isGameViewportPlayable("dragon")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile(false);
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (xenonShell) xenonShell.hidden = true;
    if (gtaShell) gtaShell.hidden = true;
    if (towerShell) towerShell.hidden = true;
    if (pongShell) pongShell.hidden = true;
    if (nfsShell) nfsShell.hidden = true;
    if (dragonShell) dragonShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.DragonGame.open(name);
  });
}

if (startGtaButton) {
  startGtaButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.GtaGame || !isGameViewportPlayable("gta")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile(false);
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (xenonShell) xenonShell.hidden = true;
    if (dragonShell) dragonShell.hidden = true;
    if (towerShell) towerShell.hidden = true;
    if (pongShell) pongShell.hidden = true;
    if (nfsShell) nfsShell.hidden = true;
    if (gtaShell) gtaShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.GtaGame.open(name);
  });
}

if (startTowerButton) {
  startTowerButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.TowerGame || !isGameViewportPlayable("tower")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile(true);
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (xenonShell) xenonShell.hidden = true;
    if (dragonShell) dragonShell.hidden = true;
    if (gtaShell) gtaShell.hidden = true;
    if (pongShell) pongShell.hidden = true;
    if (nfsShell) nfsShell.hidden = true;
    if (towerShell) towerShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.TowerGame.open(name);
  });
}

if (startPongButton) {
  startPongButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.PongGame || !isGameViewportPlayable("pong")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile(false);
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (xenonShell) xenonShell.hidden = true;
    if (dragonShell) dragonShell.hidden = true;
    if (gtaShell) gtaShell.hidden = true;
    if (towerShell) towerShell.hidden = true;
    if (nfsShell) nfsShell.hidden = true;
    if (pongShell) pongShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.PongGame.open(name);
  });
}

if (startNfsButton) {
  startNfsButton.addEventListener("click", () => {
    const profile = profileForName(selectedName);
    if (!dataWritable || !profile || !window.NfsGame || !isGameViewportPlayable("nfs")) return;
    const name = profile.name;
    if (!saveAppData({ ...appData, name })) return;
    WortweltenFullscreen.enterIfMobile(false);
    startScreen.hidden = true;
    gameShell.hidden = true;
    belowGame.hidden = true;
    underwaterShell.hidden = true;
    if (xenonShell) xenonShell.hidden = true;
    if (dragonShell) dragonShell.hidden = true;
    if (gtaShell) gtaShell.hidden = true;
    if (towerShell) towerShell.hidden = true;
    if (pongShell) pongShell.hidden = true;
    if (nfsShell) nfsShell.hidden = false;
    window.scrollTo(0, 0);
    WortweltenFullscreen.syncViewport();
    window.NfsGame.open(name);
  });
}

function showMenu() {
  document.body.classList.remove("playing", "uw-playing", "xn-playing", "dr-playing", "gta-playing", "td-playing", "pg-playing", "nfs-playing");
  WortweltenFullscreen.exit();
  updateOrientation();
  startScreen.hidden = false;
  gameShell.hidden = true;
  belowGame.hidden = true;
  underwaterShell.hidden = true;
  if (xenonShell) xenonShell.hidden = true;
  if (dragonShell) dragonShell.hidden = true;
  if (gtaShell) gtaShell.hidden = true;
  if (towerShell) towerShell.hidden = true;
  if (pongShell) pongShell.hidden = true;
  if (nfsShell) nfsShell.hidden = true;
  renderMenu();
  profileSelect.focus();
}

const brandLink = document.querySelector(".masthead .brand");
if (brandLink) {
  brandLink.addEventListener("click", event => {
    if (!gameShell.hidden && typeof window.exitDungeonToMenu === "function") {
      event.preventDefault();
      window.exitDungeonToMenu();
    } else if (!underwaterShell.hidden && window.UnderwaterGame && typeof window.UnderwaterGame.close === "function") {
      event.preventDefault();
      window.UnderwaterGame.close();
    } else if (xenonShell && !xenonShell.hidden && window.XenonGame && typeof window.XenonGame.close === "function") {
      event.preventDefault();
      window.XenonGame.close();
    } else if (dragonShell && !dragonShell.hidden && window.DragonGame && typeof window.DragonGame.close === "function") {
      event.preventDefault();
      window.DragonGame.close();
    } else if (gtaShell && !gtaShell.hidden && window.GtaGame && typeof window.GtaGame.close === "function") {
      event.preventDefault();
      window.GtaGame.close();
    } else if (towerShell && !towerShell.hidden && window.TowerGame && typeof window.TowerGame.close === "function") {
      event.preventDefault();
      window.TowerGame.close();
    } else if (pongShell && !pongShell.hidden && window.PongGame && typeof window.PongGame.close === "function") {
      event.preventDefault();
      window.PongGame.close();
    } else if (nfsShell && !nfsShell.hidden && window.NfsGame && typeof window.NfsGame.close === "function") {
      event.preventDefault();
      window.NfsGame.close();
    }
  });
}

renderMenu();
