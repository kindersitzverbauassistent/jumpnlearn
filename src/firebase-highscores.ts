import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export type GameMode = 'dungeon' | 'underwater' | 'xenon' | 'dragon' | 'gta' | 'tower' | 'pong' | 'nfs';

export interface CloudHighscoreEntry {
  id: string;
  ownerUid: string;
  name: string;
  game: GameMode;
  score: number;
  date: string;
}

export interface CloudBaseWord {
  id: string;
  german: string;
  english: string;
  createdAt: string;
  updatedAt: string;
}

export interface CloudAuthUser {
  uid: string;
  displayName: string;
  emailVerified: boolean;
  isAnonymous: boolean;
  isAdmin: boolean;
}

export type WordMasteryCategory = 'nochNicht' | 'soLala' | 'sicher';

export interface CloudPlayerProfile {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CloudPlayerWord {
  id: string;
  german: string;
  english: string;
  createdAt: string;
  updatedAt: string;
}

export interface CloudWordStat {
  id: string;
  right: number;
  wrong: number;
  category: WordMasteryCategory;
  correctStreak: number;
  firstSeenAt: string;
  updatedAt: string;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const ADMIN_EMAIL = 'ahuf77@gmail.com';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const MAX_PLAYER_NAME_LENGTH = 30;
const MAX_WORD_LENGTH = 60;
const MAX_SCORE = 100_000_000;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function sanitizePlayerName(rawName: string, fallback = 'Spieler'): string {
  const cleaned = rawName.replace(/[\r\n]+/g, ' ').trim();
  const base = cleaned || fallback.trim() || 'Spieler';
  return base.slice(0, MAX_PLAYER_NAME_LENGTH);
}

function sanitizeWordText(rawText: string): string {
  return rawText.replace(/[\r\n]+/g, ' ').trim().slice(0, MAX_WORD_LENGTH);
}

function sanitizeScore(rawScore: number): number {
  if (!Number.isFinite(rawScore)) return 0;
  return Math.min(MAX_SCORE, Math.max(0, Math.trunc(rawScore)));
}

function profileSlotSlug(name: string): string {
  const normalized = name.trim().toLocaleLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `p${(hash >>> 0).toString(36)}`;
}

function isUserAdmin(user: User | null): boolean {
  if (!user || user.isAnonymous || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === ADMIN_EMAIL;
}

function toCloudAuthUser(user: User | null): CloudAuthUser | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.isAnonymous ? 'Gast' : sanitizePlayerName(user.displayName || 'Spieler'),
    emailVerified: Boolean(user.emailVerified),
    isAnonymous: Boolean(user.isAnonymous),
    isAdmin: isUserAdmin(user),
  };
}

function formatTimestampIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function starterIndexFromId(id: string): number {
  const match = /^starter-(\d+)$/.exec(id);
  return match ? Number.parseInt(match[1], 10) : Number.POSITIVE_INFINITY;
}

type HighscoreBuckets = {
  dungeon: CloudHighscoreEntry[];
  underwater: CloudHighscoreEntry[];
  xenon: CloudHighscoreEntry[];
  dragon: CloudHighscoreEntry[];
  gta: CloudHighscoreEntry[];
  tower: CloudHighscoreEntry[];
  pong: CloudHighscoreEntry[];
  nfs: CloudHighscoreEntry[];
};

const ALL_GAME_MODES: readonly GameMode[] = ['dungeon', 'underwater', 'xenon', 'dragon', 'gta', 'tower', 'pong', 'nfs'];

let cachedHighscores: HighscoreBuckets = {
  dungeon: [],
  underwater: [],
  xenon: [],
  dragon: [],
  gta: [],
  tower: [],
  pong: [],
  nfs: [],
};
let rawCloudHighscores: HighscoreBuckets = {
  dungeon: [],
  underwater: [],
  xenon: [],
  dragon: [],
  gta: [],
  tower: [],
  pong: [],
  nfs: [],
};

function canonicalHighscoreId(game: GameMode, playerName: string): string {
  return `${game}_${profileSlotSlug(playerName)}`;
}

function deduplicateHighscores(entries: CloudHighscoreEntry[]): CloudHighscoreEntry[] {
  const byBest = (a: CloudHighscoreEntry, b: CloudHighscoreEntry) =>
    b.score - a.score || a.date.localeCompare(b.date);
  const sorted = [...entries].sort(byBest);
  const seenNames = new Set<string>();
  const unique: CloudHighscoreEntry[] = [];
  for (const entry of sorted) {
    const key = entry.name.trim().toLocaleLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    unique.push(entry);
  }
  return unique;
}

let cachedBaseWords: CloudBaseWord[] = [];
let anonymousAuthDisabled = false;
let anonymousSignInPromise: Promise<User | null> | null = null;

async function ensureAnonymousSession(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;
  if (anonymousAuthDisabled) return null;
  if (anonymousSignInPromise) return anonymousSignInPromise;

  anonymousSignInPromise = signInAnonymously(auth)
    .then((cred) => {
      anonymousAuthDisabled = false;
      return cred.user;
    })
    .catch((error) => {
      const code = (error as { code?: string })?.code || '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation'
      ) {
        anonymousAuthDisabled = true;
      }
      return null;
    })
    .finally(() => {
      anonymousSignInPromise = null;
    });

  return anonymousSignInPromise;
}

let authReadyPromise: Promise<User | null> | null = null;
function waitForAuthReady(): Promise<User | null> {
  if (authReadyPromise) return authReadyPromise;
  authReadyPromise = new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (user) {
        resolve(user);
      } else {
        void ensureAnonymousSession().then(resolve);
      }
    });
  });
  return authReadyPromise;
}

export interface CloudHighscoresApi {
  getUser: () => CloudAuthUser | null;
  isAnonymousAuthDisabled: () => boolean;
  getCachedHighscores: () => HighscoreBuckets;
  signIn: () => Promise<CloudAuthUser | null>;
  signOutUser: () => Promise<void>;
  onAuthChange: (callback: (user: CloudAuthUser | null) => void) => () => void;
  subscribeHighscores: (
    onData: (data: HighscoreBuckets) => void,
    onError?: (message: string) => void,
  ) => () => void;
  submitHighscore: (game: GameMode, rawPlayerName: string, rawScore: number) => Promise<boolean>;
  getDuplicateHighscoreCount: () => number;
  cleanupDuplicateHighscores: () => Promise<{ migrated: number; deleted: number }>;
}

export interface CloudVocabularyApi {
  getCachedWords: () => CloudBaseWord[];
  subscribeBaseWords: (
    onData: (words: CloudBaseWord[]) => void,
    onError?: (message: string) => void,
  ) => () => void;
  createBaseWord: (german: string, english: string) => Promise<CloudBaseWord>;
  updateBaseWord: (wordId: string, german: string, english: string) => Promise<void>;
  deleteBaseWord: (wordId: string) => Promise<void>;
  importBaseWords: (
    entries: Array<{ id?: string; german: string; english: string }>,
  ) => Promise<{ added: number; skipped: number }>;
  repairBaseWords: (
    creates: Array<{ id: string; german: string; english: string }>,
    deleteIds: string[],
  ) => Promise<{ created: number; deleted: number }>;
}

export interface CloudPlayerSyncApi {
  profileIdForName: (rawName: string) => string;
  getCachedProfiles: () => CloudPlayerProfile[];
  subscribeProfiles: (
    onData: (profiles: CloudPlayerProfile[]) => void,
    onError?: (message: string) => void,
  ) => () => void;
  ensureProfile: (rawName: string) => Promise<CloudPlayerProfile>;
  subscribeProfileData: (
    rawName: string,
    onWords: (words: CloudPlayerWord[]) => void,
    onStats: (stats: CloudWordStat[]) => void,
    onError?: (message: string) => void,
  ) => () => void;
  createPlayerWord: (rawName: string, german: string, english: string) => Promise<CloudPlayerWord>;
  updatePlayerWord: (rawName: string, wordId: string, german: string, english: string) => Promise<void>;
  deletePlayerWord: (rawName: string, wordId: string) => Promise<void>;
  importPlayerWords: (
    rawName: string,
    entries: Array<{ id?: string; german: string; english: string }>,
    existingEnglishKeys?: string[],
  ) => Promise<{ added: number; skipped: number }>;
  recordWordAnswer: (
    rawName: string,
    wordId: string,
    correct: boolean,
    fallbackStat?: { right: number; wrong: number; category?: string; correctStreak?: number },
  ) => Promise<CloudWordStat | null>;
  migrateLegacyLocalData: (
    legacyProfiles: Array<{
      name: string;
      stats?: Array<{ id: string; right: number; wrong: number; category?: string; correctStreak?: number }>;
    }>,
    legacyWords: Array<{ id?: string; german: string; english: string }>,
  ) => Promise<{ profiles: number; words: number; stats: number }>;
}

const cloudHighscoresApi: CloudHighscoresApi = {
  getUser() {
    return toCloudAuthUser(auth.currentUser);
  },

  isAnonymousAuthDisabled() {
    return anonymousAuthDisabled;
  },

  getCachedHighscores() {
    return cachedHighscores;
  },

  async signIn() {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return toCloudAuthUser(result.user);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          `Diese Domain (${window.location.hostname}) muss in Firebase Authentication unter „Autorisierte Domains“ freigeschaltet werden.`,
        );
      }
      throw error;
    }
  },

  async signOutUser() {
    await signOut(auth);
    await ensureAnonymousSession();
  },

  onAuthChange(callback) {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        callback(toCloudAuthUser(user));
      } else {
        void ensureAnonymousSession().then((anonUser) => {
          callback(toCloudAuthUser(anonUser));
        });
      }
    });
  },

  subscribeHighscores(onData, onError) {
    let active = true;
    let unsubscribeSnapshot: Unsubscribe | null = null;

    void waitForAuthReady().then(() => {
      if (!active) return;
      const collectionPath = 'highscores';
      const highscoresQuery = query(
        collection(db, collectionPath),
        where('isPublic', '==', true),
        limit(240),
      );

      unsubscribeSnapshot = onSnapshot(
        highscoresQuery,
        (snapshot) => {
          const buckets: HighscoreBuckets = {
            dungeon: [],
            underwater: [],
            xenon: [],
            dragon: [],
            gta: [],
            tower: [],
            pong: [],
            nfs: [],
          };

          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const game: GameMode | null =
              data.game === 'dungeon' ||
              data.game === 'underwater' ||
              data.game === 'xenon' ||
              data.game === 'dragon' ||
              data.game === 'gta' ||
              data.game === 'tower' ||
              data.game === 'pong' ||
              data.game === 'nfs'
                ? data.game
                : null;
            if (!game || typeof data.playerName !== 'string' || typeof data.score !== 'number') return;

            const entry: CloudHighscoreEntry = {
              id: docSnap.id,
              ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
              name: data.playerName,
              game,
              score: Math.trunc(data.score),
              date: formatTimestampIso(data.updatedAt || data.createdAt),
            };

            buckets[game].push(entry);
          });

          rawCloudHighscores = buckets;
          cachedHighscores = {
            dungeon: deduplicateHighscores(buckets.dungeon).slice(0, 20),
            underwater: deduplicateHighscores(buckets.underwater).slice(0, 20),
            xenon: deduplicateHighscores(buckets.xenon).slice(0, 20),
            dragon: deduplicateHighscores(buckets.dragon).slice(0, 20),
            gta: deduplicateHighscores(buckets.gta).slice(0, 20),
            tower: deduplicateHighscores(buckets.tower).slice(0, 20),
            pong: deduplicateHighscores(buckets.pong).slice(0, 20),
            nfs: deduplicateHighscores(buckets.nfs).slice(0, 20),
          };
          onData(cachedHighscores);
        },
        (error) => {
          onError?.('Globale Highscores konnten gerade nicht geladen werden.');
          try {
            handleFirestoreError(error, OperationType.LIST, collectionPath);
          } catch {
            // Structured error logged without breaking local UI.
          }
        },
      );
    });

    return () => {
      active = false;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
    };
  },

  async submitHighscore(game, rawPlayerName, rawScore) {
    let user = auth.currentUser;
    if (!user) {
      await waitForAuthReady();
      user = auth.currentUser || (await ensureAnonymousSession());
    }
    if (!user) {
      return false;
    }

    const score = sanitizeScore(rawScore);
    if (score <= 0) {
      return false;
    }

    if (!VALID_ID_REGEX.test(user.uid) || user.uid.length > 90) {
      return false;
    }

    const playerName = sanitizePlayerName(rawPlayerName, user.displayName || 'Spieler');
    const normalizedName = playerName.trim().toLocaleLowerCase();

    // Prevent writing if this player name already has an equal or higher score in any existing doc
    const existingBestForName = rawCloudHighscores[game]
      .filter((entry) => entry.name.trim().toLocaleLowerCase() === normalizedName)
      .reduce((best, entry) => Math.max(best, entry.score), 0);
    if (score <= existingBestForName) {
      return false;
    }

    const scoreId = canonicalHighscoreId(game, playerName);
    const docPath = `highscores/${scoreId}`;
    const docRef = doc(db, 'highscores', scoreId);

    let existingSnap;
    try {
      existingSnap = await getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      const existingScore = typeof existingData.score === 'number' ? Math.trunc(existingData.score) : 0;
      if (score <= existingScore) {
        return false;
      }

      try {
        await updateDoc(docRef, {
          playerName,
          score,
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    } else {
      try {
        await setDoc(docRef, {
          ownerUid: user.uid,
          playerName,
          game,
          score,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }
    }
  },

  getDuplicateHighscoreCount() {
    let legacyOrDupes = 0;
    for (const game of ALL_GAME_MODES) {
      for (const entry of rawCloudHighscores[game]) {
        const expectedId = canonicalHighscoreId(game, entry.name);
        if (entry.id !== expectedId) {
          legacyOrDupes++;
        }
      }
    }
    return legacyOrDupes;
  },

  async cleanupDuplicateHighscores() {
    const user = requireAdminUser();
    const deleteIds: string[] = [];
    const toUpsert: Array<{ id: string; game: GameMode; name: string; score: number; existsCanonical: boolean; existingCanonicalScore: number }> = [];

    for (const game of ALL_GAME_MODES) {
      const rawList = rawCloudHighscores[game];
      const byId = new Map(rawList.map((e) => [e.id, e]));
      const bestByName = deduplicateHighscores(rawList);

      for (const entry of rawList) {
        const expectedId = canonicalHighscoreId(game, entry.name);
        if (entry.id !== expectedId) {
          deleteIds.push(entry.id);
        }
      }

      for (const best of bestByName) {
        const expectedId = canonicalHighscoreId(game, best.name);
        const existingCanonical = byId.get(expectedId);
        if (!existingCanonical) {
          toUpsert.push({
            id: expectedId,
            game,
            name: sanitizePlayerName(best.name),
            score: sanitizeScore(best.score),
            existsCanonical: false,
            existingCanonicalScore: 0,
          });
        } else if (best.score > existingCanonical.score) {
          toUpsert.push({
            id: expectedId,
            game,
            name: sanitizePlayerName(best.name),
            score: sanitizeScore(best.score),
            existsCanonical: true,
            existingCanonicalScore: existingCanonical.score,
          });
        }
      }
    }

    if (!deleteIds.length && !toUpsert.length) {
      return { migrated: 0, deleted: 0 };
    }

    const batch = writeBatch(db);
    for (const item of toUpsert) {
      const ref = doc(db, 'highscores', item.id);
      if (item.existsCanonical) {
        batch.update(ref, {
          playerName: item.name,
          score: item.score,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerUid: user.uid,
          playerName: item.name,
          game: item.game,
          score: item.score,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const id of deleteIds) {
      batch.delete(doc(db, 'highscores', id));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'highscores');
    }

    return { migrated: toUpsert.length, deleted: deleteIds.length };
  },
};

function requireAdminUser(): User {
  const user = auth.currentUser;
  if (!isUserAdmin(user)) {
    throw new Error('Nur das Admin-Konto darf den zentralen Basiswortschatz bearbeiten.');
  }
  if (!user || !VALID_ID_REGEX.test(user.uid) || user.uid.length > 128) {
    throw new Error('Ungültige Admin-Benutzer-ID.');
  }
  return user;
}

const cloudVocabularyApi: CloudVocabularyApi = {
  getCachedWords() {
    return cachedBaseWords;
  },

  subscribeBaseWords(onData, onError) {
    let active = true;
    let unsubscribeSnapshot: Unsubscribe | null = null;

    void waitForAuthReady().then(() => {
      if (!active) return;
      const collectionPath = 'baseVocabulary';
      const wordsQuery = query(
        collection(db, collectionPath),
        where('isActive', '==', true),
        limit(2000),
      );

      unsubscribeSnapshot = onSnapshot(
        wordsQuery,
        (snapshot) => {
          const words: CloudBaseWord[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (typeof data.german !== 'string' || typeof data.english !== 'string') return;
            const german = sanitizeWordText(data.german);
            const english = sanitizeWordText(data.english);
            if (!german || !english) return;
            words.push({
              id: docSnap.id,
              german,
              english,
              createdAt: formatTimestampIso(data.createdAt || data.updatedAt),
              updatedAt: formatTimestampIso(data.updatedAt || data.createdAt),
            });
          });

          words.sort((a, b) => {
            const idxA = starterIndexFromId(a.id);
            const idxB = starterIndexFromId(b.id);
            if (idxA !== idxB) return idxA - idxB;
            return a.german.localeCompare(b.german, 'de');
          });

          cachedBaseWords = words;
          onData(cachedBaseWords);
        },
        (error) => {
          onError?.('Basiswortschatz konnte online nicht geladen werden (lokaler Fallback aktiv).');
          try {
            handleFirestoreError(error, OperationType.LIST, collectionPath);
          } catch {
            // Structured error logged without breaking local gameplay.
          }
        },
      );
    });

    return () => {
      active = false;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
    };
  },

  async createBaseWord(rawGerman, rawEnglish) {
    const user = requireAdminUser();
    const german = sanitizeWordText(rawGerman);
    const english = sanitizeWordText(rawEnglish);
    if (!german || !english) {
      throw new Error('Bitte beide Übersetzungen eingeben.');
    }

    const wordId = `base-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const docPath = `baseVocabulary/${wordId}`;
    try {
      await setDoc(doc(db, 'baseVocabulary', wordId), {
        german,
        english,
        isActive: true,
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }

    const nowIso = new Date().toISOString();
    return {
      id: wordId,
      german,
      english,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  async updateBaseWord(wordId, rawGerman, rawEnglish) {
    const user = requireAdminUser();
    if (!VALID_ID_REGEX.test(wordId) || wordId.length > 128) {
      throw new Error('Ungültige Vokabel-ID.');
    }
    const german = sanitizeWordText(rawGerman);
    const english = sanitizeWordText(rawEnglish);
    if (!german || !english) {
      throw new Error('Bitte beide Übersetzungen eingeben.');
    }

    const docPath = `baseVocabulary/${wordId}`;
    try {
      await updateDoc(doc(db, 'baseVocabulary', wordId), {
        german,
        english,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  async deleteBaseWord(wordId) {
    requireAdminUser();
    if (!VALID_ID_REGEX.test(wordId) || wordId.length > 128) {
      throw new Error('Ungültige Vokabel-ID.');
    }
    const docPath = `baseVocabulary/${wordId}`;
    try {
      await deleteDoc(doc(db, 'baseVocabulary', wordId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  async importBaseWords(entries) {
    const user = requireAdminUser();
    const existingIds = new Set(cachedBaseWords.map((w) => w.id));
    const existingEnglish = new Set(cachedBaseWords.map((w) => w.english.trim().toLocaleLowerCase()));
    const toWrite: Array<{ id: string; german: string; english: string }> = [];
    let skipped = 0;

    entries.forEach((item, index) => {
      const german = sanitizeWordText(item.german);
      const english = sanitizeWordText(item.english);
      if (!german || !english) {
        skipped++;
        return;
      }
      const key = english.toLocaleLowerCase();
      if (existingEnglish.has(key)) {
        skipped++;
        return;
      }
      let candidateId = item.id && VALID_ID_REGEX.test(item.id)
        ? item.id.slice(0, 128)
        : `base-${Date.now()}-${index}`;
      while (existingIds.has(candidateId)) {
        candidateId = `${candidateId.slice(0, 120)}-1`;
      }
      existingIds.add(candidateId);
      existingEnglish.add(key);
      toWrite.push({ id: candidateId, german, english });
    });

    const CHUNK_SIZE = 400;
    for (let i = 0; i < toWrite.length; i += CHUNK_SIZE) {
      const slice = toWrite.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const word of slice) {
        batch.set(doc(db, 'baseVocabulary', word.id), {
          german: word.german,
          english: word.english,
          isActive: true,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'baseVocabulary');
      }
    }

    return { added: toWrite.length, skipped };
  },

  async repairBaseWords(creates, deleteIds) {
    const user = requireAdminUser();
    const ops: Array<
      | { type: 'delete'; id: string }
      | { type: 'create'; id: string; german: string; english: string }
    > = [];

    const seenDeletes = new Set<string>();
    for (const rawId of deleteIds) {
      if (!VALID_ID_REGEX.test(rawId) || rawId.length > 128 || seenDeletes.has(rawId)) continue;
      seenDeletes.add(rawId);
      ops.push({ type: 'delete', id: rawId });
    }

    const seenCreates = new Set<string>();
    for (const item of creates) {
      if (!VALID_ID_REGEX.test(item.id) || item.id.length > 128 || seenCreates.has(item.id)) continue;
      const german = sanitizeWordText(item.german);
      const english = sanitizeWordText(item.english);
      if (!german || !english) continue;
      seenCreates.add(item.id);
      ops.push({ type: 'create', id: item.id, german, english });
    }

    const CHUNK_SIZE = 400;
    let deleted = 0;
    let created = 0;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const slice = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of slice) {
        if (op.type === 'delete') {
          batch.delete(doc(db, 'baseVocabulary', op.id));
          deleted++;
        } else {
          batch.set(doc(db, 'baseVocabulary', op.id), {
            german: op.german,
            english: op.english,
            isActive: true,
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          created++;
        }
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'baseVocabulary');
      }
    }

    return { created, deleted };
  },
};

let cachedProfiles: CloudPlayerProfile[] = [];
const ensuredProfileIds = new Set<string>();
const MAX_STAT_COUNT = 1_000_000;
const PROFILE_ID_REGEX = /^p[a-z0-9]+$/;

function sanitizeStatCount(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(MAX_STAT_COUNT, Math.max(0, Math.trunc(raw)));
}

function sanitizeCategory(raw: unknown, right = 0, wrong = 0): WordMasteryCategory {
  if (raw === 'nochNicht' || raw === 'soLala' || raw === 'sicher') return raw;
  const attempts = right + wrong;
  if (attempts === 0 || right <= wrong) return 'nochNicht';
  if (right >= 3 && right / attempts >= 0.8) return 'sicher';
  return 'soLala';
}

function sanitizeStreak(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.trunc(raw) : 0;
  return Math.min(2, Math.max(0, n));
}

function computeNextWordStat(
  current: { right: number; wrong: number; category?: unknown; correctStreak?: unknown },
  correct: boolean,
): { right: number; wrong: number; category: WordMasteryCategory; correctStreak: number } {
  const stages: WordMasteryCategory[] = ['nochNicht', 'soLala', 'sicher'];
  const curRight = sanitizeStatCount(current.right);
  const curWrong = sanitizeStatCount(current.wrong);
  const curCat = sanitizeCategory(current.category, curRight, curWrong);
  const curStreak = sanitizeStreak(current.correctStreak);
  const streak = correct ? curStreak + 1 : 0;
  const change = correct ? (streak === 3 ? 1 : 0) : -1;
  const nextStage = Math.max(0, Math.min(stages.length - 1, stages.indexOf(curCat) + change));
  return {
    right: sanitizeStatCount(curRight + (correct ? 1 : 0)),
    wrong: sanitizeStatCount(curWrong + (correct ? 0 : 1)),
    category: stages[nextStage],
    correctStreak: streak === 3 ? 0 : Math.min(2, streak),
  };
}

async function requireSignedInSession(): Promise<User> {
  let user = auth.currentUser;
  if (!user) {
    await waitForAuthReady();
    user = auth.currentUser || (await ensureAnonymousSession());
  }
  if (!user || !VALID_ID_REGEX.test(user.uid) || user.uid.length > 128) {
    throw new Error('Online-Synchronisation benötigt eine aktive Firebase-Sitzung.');
  }
  return user;
}

async function ensureProfileDoc(rawName: string): Promise<CloudPlayerProfile> {
  const user = await requireSignedInSession();
  const displayName = sanitizePlayerName(rawName, '');
  if (!displayName) {
    throw new Error('Bitte einen gültigen Profilnamen angeben.');
  }
  const normalizedName = displayName.toLocaleLowerCase();
  const profileId = profileSlotSlug(displayName);
  if (!PROFILE_ID_REGEX.test(profileId) || profileId.length > 40) {
    throw new Error('Ungültige Profil-ID.');
  }

  const existingCached = cachedProfiles.find((p) => p.id === profileId);
  if (existingCached && ensuredProfileIds.has(profileId)) {
    return existingCached;
  }

  const docPath = `playerProfiles/${profileId}`;
  const docRef = doc(db, 'playerProfiles', profileId);
  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (snap.exists()) {
    ensuredProfileIds.add(profileId);
    const data = snap.data();
    return {
      id: profileId,
      name: typeof data.displayName === 'string' && data.displayName.trim() ? data.displayName.trim() : displayName,
      createdAt: formatTimestampIso(data.createdAt || data.updatedAt),
      updatedAt: formatTimestampIso(data.updatedAt || data.createdAt),
    };
  }

  try {
    await setDoc(docRef, {
      displayName,
      normalizedName,
      ownerUid: user.uid,
      isShared: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  ensuredProfileIds.add(profileId);
  const nowIso = new Date().toISOString();
  return {
    id: profileId,
    name: displayName,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

const cloudPlayerSyncApi: CloudPlayerSyncApi = {
  profileIdForName(rawName) {
    return profileSlotSlug(rawName);
  },

  getCachedProfiles() {
    return cachedProfiles;
  },

  subscribeProfiles(onData, onError) {
    let active = true;
    let unsubscribeSnapshot: Unsubscribe | null = null;

    void waitForAuthReady().then((user) => {
      if (!active) return;
      if (!user) {
        onError?.('Online-Profile konnten nicht geladen werden (keine aktive Firebase-Anmeldung).');
        return;
      }
      const collectionPath = 'playerProfiles';
      const profilesQuery = query(
        collection(db, collectionPath),
        where('isShared', '==', true),
        limit(100),
      );

      unsubscribeSnapshot = onSnapshot(
        profilesQuery,
        (snapshot) => {
          const profiles: CloudPlayerProfile[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (typeof data.displayName !== 'string' || !data.displayName.trim()) return;
            ensuredProfileIds.add(docSnap.id);
            profiles.push({
              id: docSnap.id,
              name: sanitizePlayerName(data.displayName),
              createdAt: formatTimestampIso(data.createdAt || data.updatedAt),
              updatedAt: formatTimestampIso(data.updatedAt || data.createdAt),
            });
          });
          profiles.sort((a, b) => a.name.localeCompare(b.name, 'de'));
          cachedProfiles = profiles;
          onData(cachedProfiles);
        },
        (error) => {
          onError?.('Online-Profile konnten gerade nicht synchronisiert werden.');
          try {
            handleFirestoreError(error, OperationType.LIST, collectionPath);
          } catch {
            // Structured error logged without crashing UI.
          }
        },
      );
    });

    return () => {
      active = false;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
    };
  },

  async ensureProfile(rawName) {
    return ensureProfileDoc(rawName);
  },

  subscribeProfileData(rawName, onWords, onStats, onError) {
    let active = true;
    let unsubWords: Unsubscribe | null = null;
    let unsubStats: Unsubscribe | null = null;
    const profileId = profileSlotSlug(rawName);

    if (!rawName.trim() || !PROFILE_ID_REGEX.test(profileId)) {
      onWords([]);
      onStats([]);
      return () => {};
    }

    void ensureProfileDoc(rawName)
      .then(() => {
        if (!active) return;

        const wordsPath = `playerProfiles/${profileId}/words`;
        const wordsQuery = query(
          collection(db, 'playerProfiles', profileId, 'words'),
          where('profileId', '==', profileId),
          where('isActive', '==', true),
          limit(1000),
        );

        unsubWords = onSnapshot(
          wordsQuery,
          (snapshot) => {
            const words: CloudPlayerWord[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data();
              if (typeof data.german !== 'string' || typeof data.english !== 'string') return;
              const german = sanitizeWordText(data.german);
              const english = sanitizeWordText(data.english);
              if (!german || !english) return;
              words.push({
                id: docSnap.id,
                german,
                english,
                createdAt: formatTimestampIso(data.createdAt || data.updatedAt),
                updatedAt: formatTimestampIso(data.updatedAt || data.createdAt),
              });
            });
            words.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.german.localeCompare(b.german, 'de'));
            onWords(words);
          },
          (error) => {
            onError?.('Online-Vokabeln konnten gerade nicht synchronisiert werden.');
            try {
              handleFirestoreError(error, OperationType.LIST, wordsPath);
            } catch {
              // Logged cleanly.
            }
          },
        );

        const statsPath = `playerProfiles/${profileId}/stats`;
        const statsQuery = query(
          collection(db, 'playerProfiles', profileId, 'stats'),
          where('profileId', '==', profileId),
          where('isActive', '==', true),
          limit(2000),
        );

        unsubStats = onSnapshot(
          statsQuery,
          (snapshot) => {
            const stats: CloudWordStat[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data();
              const right = typeof data.right === 'number' ? sanitizeStatCount(data.right) : 0;
              const wrong = typeof data.wrong === 'number' ? sanitizeStatCount(data.wrong) : 0;
              stats.push({
                id: docSnap.id,
                right,
                wrong,
                category: sanitizeCategory(data.category, right, wrong),
                correctStreak: sanitizeStreak(data.correctStreak),
                firstSeenAt: formatTimestampIso(data.firstSeenAt || data.updatedAt),
                updatedAt: formatTimestampIso(data.updatedAt || data.firstSeenAt),
              });
            });
            onStats(stats);
          },
          (error) => {
            onError?.('Lernstatistik konnte gerade nicht synchronisiert werden.');
            try {
              handleFirestoreError(error, OperationType.LIST, statsPath);
            } catch {
              // Logged cleanly.
            }
          },
        );
      })
      .catch((error) => {
        if (!active) return;
        onError?.(
          error instanceof Error && !error.message.startsWith('{')
            ? error.message
            : 'Online-Synchronisation ist derzeit nicht verfügbar.',
        );
      });

    return () => {
      active = false;
      if (unsubWords) {
        unsubWords();
        unsubWords = null;
      }
      if (unsubStats) {
        unsubStats();
        unsubStats = null;
      }
    };
  },

  async createPlayerWord(rawName, rawGerman, rawEnglish) {
    const user = await requireSignedInSession();
    const profile = await ensureProfileDoc(rawName);
    const german = sanitizeWordText(rawGerman);
    const english = sanitizeWordText(rawEnglish);
    if (!german || !english) {
      throw new Error('Bitte beide Übersetzungen eingeben.');
    }

    const wordId = `word-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const docPath = `playerProfiles/${profile.id}/words/${wordId}`;
    try {
      await setDoc(doc(db, 'playerProfiles', profile.id, 'words', wordId), {
        profileId: profile.id,
        ownerUid: user.uid,
        german,
        english,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }

    const nowIso = new Date().toISOString();
    return {
      id: wordId,
      german,
      english,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  async updatePlayerWord(rawName, wordId, rawGerman, rawEnglish) {
    await requireSignedInSession();
    const profile = await ensureProfileDoc(rawName);
    if (!VALID_ID_REGEX.test(wordId) || wordId.length > 128) {
      throw new Error('Ungültige Vokabel-ID.');
    }
    const german = sanitizeWordText(rawGerman);
    const english = sanitizeWordText(rawEnglish);
    if (!german || !english) {
      throw new Error('Bitte beide Übersetzungen eingeben.');
    }

    const docPath = `playerProfiles/${profile.id}/words/${wordId}`;
    try {
      await updateDoc(doc(db, 'playerProfiles', profile.id, 'words', wordId), {
        german,
        english,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  async deletePlayerWord(rawName, wordId) {
    await requireSignedInSession();
    const profile = await ensureProfileDoc(rawName);
    if (!VALID_ID_REGEX.test(wordId) || wordId.length > 128) {
      throw new Error('Ungültige Vokabel-ID.');
    }

    const docPath = `playerProfiles/${profile.id}/words/${wordId}`;
    try {
      await deleteDoc(doc(db, 'playerProfiles', profile.id, 'words', wordId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  async importPlayerWords(rawName, entries, existingEnglishKeys = []) {
    const user = await requireSignedInSession();
    const profile = await ensureProfileDoc(rawName);
    const seenEnglish = new Set(existingEnglishKeys.map((k) => k.trim().toLocaleLowerCase()));
    const seenIds = new Set<string>();
    const toWrite: Array<{ id: string; german: string; english: string }> = [];
    let skipped = 0;

    entries.forEach((item, index) => {
      const german = sanitizeWordText(item.german);
      const english = sanitizeWordText(item.english);
      if (!german || !english) {
        skipped++;
        return;
      }
      const key = english.toLocaleLowerCase();
      if (seenEnglish.has(key)) {
        skipped++;
        return;
      }
      let candidateId =
        item.id && VALID_ID_REGEX.test(item.id)
          ? item.id.slice(0, 128)
          : `word-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
      while (seenIds.has(candidateId)) {
        candidateId = `${candidateId.slice(0, 120)}-1`;
      }
      seenIds.add(candidateId);
      seenEnglish.add(key);
      toWrite.push({ id: candidateId, german, english });
    });

    const CHUNK_SIZE = 400;
    const wordsPath = `playerProfiles/${profile.id}/words`;
    for (let i = 0; i < toWrite.length; i += CHUNK_SIZE) {
      const slice = toWrite.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const word of slice) {
        batch.set(doc(db, 'playerProfiles', profile.id, 'words', word.id), {
          profileId: profile.id,
          ownerUid: user.uid,
          german: word.german,
          english: word.english,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, wordsPath);
      }
    }

    return { added: toWrite.length, skipped };
  },

  async recordWordAnswer(rawName, wordId, correct, fallbackStat) {
    if (!rawName.trim() || !VALID_ID_REGEX.test(wordId) || wordId.length > 128) {
      return null;
    }
    const user = await requireSignedInSession();
    const profile = await ensureProfileDoc(rawName);
    const docPath = `playerProfiles/${profile.id}/stats/${wordId}`;
    const docRef = doc(db, 'playerProfiles', profile.id, 'stats', wordId);

    let existingSnap;
    try {
      existingSnap = await getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }

    const nowIso = new Date().toISOString();
    if (existingSnap.exists()) {
      const data = existingSnap.data();
      const base = {
        right: typeof data.right === 'number' ? data.right : 0,
        wrong: typeof data.wrong === 'number' ? data.wrong : 0,
        category: data.category,
        correctStreak: data.correctStreak,
      };
      const next = computeNextWordStat(base, correct);
      try {
        await updateDoc(docRef, {
          right: next.right,
          wrong: next.wrong,
          category: next.category,
          correctStreak: next.correctStreak,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
      return {
        id: wordId,
        ...next,
        firstSeenAt: formatTimestampIso(data.firstSeenAt || data.updatedAt),
        updatedAt: nowIso,
      };
    }

    const base = fallbackStat || { right: 0, wrong: 0, category: 'nochNicht', correctStreak: 0 };
    const next = computeNextWordStat(base, correct);
    try {
      await setDoc(docRef, {
        profileId: profile.id,
        wordId,
        ownerUid: user.uid,
        right: next.right,
        wrong: next.wrong,
        category: next.category,
        correctStreak: next.correctStreak,
        isActive: true,
        firstSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return {
      id: wordId,
      ...next,
      firstSeenAt: nowIso,
      updatedAt: nowIso,
    };
  },

  async migrateLegacyLocalData(legacyProfiles, legacyWords) {
    const user = await requireSignedInSession();
    let migratedProfiles = 0;
    let migratedWords = 0;
    let migratedStats = 0;

    for (const rawProfile of legacyProfiles) {
      const cleanName = sanitizePlayerName(rawProfile.name || '', '');
      if (!cleanName) continue;
      const profile = await ensureProfileDoc(cleanName);
      migratedProfiles++;

      // Upload legacy custom words (preserving existing IDs when valid, avoiding overwrites)
      const validLegacyWords = (legacyWords || []).filter((w) => {
        const g = sanitizeWordText(w.german || '');
        const e = sanitizeWordText(w.english || '');
        return Boolean(g && e);
      });

      if (validLegacyWords.length > 0) {
        const CHUNK = 200;
        for (let i = 0; i < validLegacyWords.length; i += CHUNK) {
          const slice = validLegacyWords.slice(i, i + CHUNK);
          const batch = writeBatch(db);
          let batchCount = 0;
          for (let j = 0; j < slice.length; j++) {
            const w = slice[j];
            const wordId =
              w.id && VALID_ID_REGEX.test(w.id)
                ? w.id.slice(0, 128)
                : `word-mig-${Date.now()}-${i + j}`;
            const ref = doc(db, 'playerProfiles', profile.id, 'words', wordId);
            const snap = await getDoc(ref);
            if (snap.exists()) continue;
            batch.set(ref, {
              profileId: profile.id,
              ownerUid: user.uid,
              german: sanitizeWordText(w.german),
              english: sanitizeWordText(w.english),
              isActive: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            batchCount++;
            migratedWords++;
          }
          if (batchCount > 0) {
            try {
              await batch.commit();
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `playerProfiles/${profile.id}/words`);
            }
          }
        }
      }

      // Upload legacy non-zero learning stats monotonically
      const validStats = (rawProfile.stats || []).filter(
        (s) => s && typeof s.id === 'string' && VALID_ID_REGEX.test(s.id) && s.id.length <= 128 && (s.right > 0 || s.wrong > 0),
      );
      if (validStats.length > 0) {
        const CHUNK = 200;
        for (let i = 0; i < validStats.length; i += CHUNK) {
          const slice = validStats.slice(i, i + CHUNK);
          const batch = writeBatch(db);
          let batchCount = 0;
          for (const s of slice) {
            const ref = doc(db, 'playerProfiles', profile.id, 'stats', s.id);
            const snap = await getDoc(ref);
            const right = sanitizeStatCount(s.right);
            const wrong = sanitizeStatCount(s.wrong);
            const category = sanitizeCategory(s.category, right, wrong);
            const correctStreak = sanitizeStreak(s.correctStreak);
            if (snap.exists()) {
              const cur = snap.data();
              const curRight = typeof cur.right === 'number' ? sanitizeStatCount(cur.right) : 0;
              const curWrong = typeof cur.wrong === 'number' ? sanitizeStatCount(cur.wrong) : 0;
              const mergedRight = Math.max(curRight, right);
              const mergedWrong = Math.max(curWrong, wrong);
              if (mergedRight > curRight || mergedWrong > curWrong) {
                batch.update(ref, {
                  right: mergedRight,
                  wrong: mergedWrong,
                  category: sanitizeCategory(cur.category || category, mergedRight, mergedWrong),
                  correctStreak: sanitizeStreak(cur.correctStreak),
                  updatedAt: serverTimestamp(),
                });
                batchCount++;
                migratedStats++;
              }
            } else {
              batch.set(ref, {
                profileId: profile.id,
                wordId: s.id,
                ownerUid: user.uid,
                right,
                wrong,
                category,
                correctStreak,
                isActive: true,
                firstSeenAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              batchCount++;
              migratedStats++;
            }
          }
          if (batchCount > 0) {
            try {
              await batch.commit();
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `playerProfiles/${profile.id}/stats`);
            }
          }
        }
      }
    }

    return { profiles: migratedProfiles, words: migratedWords, stats: migratedStats };
  },
};

declare global {
  interface Window {
    CloudHighscores?: CloudHighscoresApi;
    CloudVocabulary?: CloudVocabularyApi;
    CloudPlayerSync?: CloudPlayerSyncApi;
  }
}

window.CloudHighscores = cloudHighscoresApi;
window.CloudVocabulary = cloudVocabularyApi;
window.CloudPlayerSync = cloudPlayerSyncApi;
window.dispatchEvent(
  new CustomEvent('wortwelten:cloud-ready', {
    detail: { highscores: cloudHighscoresApi, vocabulary: cloudVocabularyApi, playerSync: cloudPlayerSyncApi },
  }),
);
