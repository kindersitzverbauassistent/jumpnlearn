import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, query, collection, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import fs from 'node:fs';

let testEnv: RulesTestEnvironment;

const uid1 = 'anonUserAlpha1';
const uid2 = 'userBeta456';
const adminUid = 'adminOwner789';
const profileSlot = 'p1abc23';

function validHighscorePayload(uid: string, game: 'dungeon' | 'underwater' | 'xenon' = 'dungeon', score = 120) {
  return {
    ownerUid: uid,
    playerName: 'Franz',
    game,
    score,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validBaseWordPayload(uid: string, german = 'der Mond', english = 'moon') {
  return {
    german,
    english,
    isActive: true,
    updatedBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validProfilePayload(uid: string, displayName = 'Franz') {
  return {
    displayName,
    normalizedName: displayName.trim().toLowerCase(),
    ownerUid: uid,
    isShared: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validPlayerWordPayload(uid: string, profileId = profileSlot, german = 'der Stern', english = 'star') {
  return {
    profileId,
    ownerUid: uid,
    german,
    english,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validWordStatPayload(uid: string, profileId = profileSlot, wordId = 'starter-0', right = 1, wrong = 0) {
  return {
    profileId,
    wordId,
    ownerUid: uid,
    right,
    wrong,
    category: 'nochNicht',
    correctStreak: right % 3,
    isActive: true,
    firstSeenAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function runRulesTests() {
  testEnv = await initializeTestEnvironment({
    projectId: 'wortwelten-rules-test',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  try {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const anonPlayerDb = testEnv.authenticatedContext(uid1, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
    const spoofedAdminDb = testEnv.authenticatedContext(uid1, { email: 'ahuf77@gmail.com', email_verified: false }).firestore();
    const user2Db = testEnv.authenticatedContext(uid2, { email: 'u2@example.com', email_verified: true }).firestore();
    const adminDb = testEnv.authenticatedContext(adminUid, { email: 'ahuf77@gmail.com', email_verified: true }).firestore();

    // Highscores happy path & adversarial checks
    await assertSucceeds(setDoc(doc(anonPlayerDb, 'highscores', `dungeon_${profileSlot}`), validHighscorePayload(uid1, 'dungeon', 150)));
    await assertSucceeds(getDoc(doc(unauthDb, 'highscores', `dungeon_${profileSlot}`)));
    await assertSucceeds(getDocs(query(collection(unauthDb, 'highscores'), where('isPublic', '==', true))));
    await assertFails(setDoc(doc(unauthDb, 'highscores', `dungeon_${profileSlot}`), validHighscorePayload('unauth')));
    await assertFails(setDoc(doc(anonPlayerDb, 'highscores', `dungeon_${profileSlot}`), validHighscorePayload(uid2)));
    await assertFails(setDoc(doc(anonPlayerDb, 'highscores', 'custom_slot_1'), validHighscorePayload(uid1)));
    await assertFails(setDoc(doc(anonPlayerDb, 'highscores', `underwater_${profileSlot}`), { ...validHighscorePayload(uid1, 'underwater'), isAdmin: true }));
    await assertFails(updateDoc(doc(anonPlayerDb, 'highscores', `dungeon_${profileSlot}`), { score: 100, updatedAt: serverTimestamp() }));

    // Base vocabulary: verified admin only for writes
    await assertSucceeds(setDoc(doc(adminDb, 'baseVocabulary', 'starter-0'), validBaseWordPayload(adminUid)));
    await assertSucceeds(getDocs(query(collection(unauthDb, 'baseVocabulary'), where('isActive', '==', true))));
    await assertFails(setDoc(doc(anonPlayerDb, 'baseVocabulary', 'starter-1'), validBaseWordPayload(uid1)));
    await assertFails(setDoc(doc(spoofedAdminDb, 'baseVocabulary', 'starter-1'), validBaseWordPayload(uid1)));

    // Online player profiles, words & stats happy path (incl. multi-device sync)
    await assertSucceeds(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot), validProfilePayload(uid1, 'Franz')));
    await assertSucceeds(getDocs(query(collection(user2Db, 'playerProfiles'), where('isShared', '==', true))));
    await assertSucceeds(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'word-1'), validPlayerWordPayload(uid1, profileSlot)));
    await assertSucceeds(getDocs(query(collection(user2Db, 'playerProfiles', profileSlot, 'words'), where('profileId', '==', profileSlot), where('isActive', '==', true))));
    await assertSucceeds(updateDoc(doc(user2Db, 'playerProfiles', profileSlot, 'words', 'word-1'), { german: 'der Abendstern', english: 'evening star', updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'stats', 'starter-0'), validWordStatPayload(uid1, profileSlot, 'starter-0', 1, 0)));
    await assertSucceeds(updateDoc(doc(user2Db, 'playerProfiles', profileSlot, 'stats', 'starter-0'), { right: 2, wrong: 0, category: 'nochNicht', correctStreak: 2, updatedAt: serverTimestamp() }));

    // Dirty Dozen adversarial checks for profiles / words / stats
    await assertFails(setDoc(doc(unauthDb, 'playerProfiles', 'p999unauth'), validProfilePayload('unauth')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', 'pmissing99', 'words', 'w1'), validPlayerWordPayload(uid1, 'pmissing99')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', 'pmissing99', 'stats', 'starter-0'), validWordStatPayload(uid1, 'pmissing99', 'starter-0')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'w-spoof'), validPlayerWordPayload(uid2, profileSlot)));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'w-ghost'), { ...validPlayerWordPayload(uid1, profileSlot), isAdmin: true }));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', 'bad_slot', 'words', 'w1'), validPlayerWordPayload(uid1, 'bad_slot')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'w-long'), validPlayerWordPayload(uid1, profileSlot, 'A'.repeat(61), 'star')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'w-mismatch'), validPlayerWordPayload(uid1, 'pother99')));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'w-backdate'), { ...validPlayerWordPayload(uid1, profileSlot), createdAt: new Date(0) }));
    await assertFails(updateDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'words', 'word-1'), { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'stats', 'w-badcat'), { ...validWordStatPayload(uid1, profileSlot, 'w-badcat'), category: 'mastered' }));
    await assertFails(updateDoc(doc(anonPlayerDb, 'playerProfiles', profileSlot, 'stats', 'starter-0'), { right: 0, wrong: 0, category: 'nochNicht', correctStreak: 0, updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(user2Db, 'playerProfiles', profileSlot)));
  } finally {
    await testEnv.cleanup();
  }
}
