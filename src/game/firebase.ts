import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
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
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { GlobalLeaderboardEntry, HeroId, SaveData } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

export function handleFirestoreError(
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'Vânător Regal').trim().slice(0, 40);
  return cleaned.length > 0 ? cleaned : 'Vânător Regal';
}

export async function loadCloudSave(uid: string): Promise<Partial<SaveData> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      gold: data.gold,
      gems: data.gems,
      trophies: data.trophies,
      accountLevel: data.accountLevel,
      accountXp: data.accountXp,
      matchesPlayed: data.matchesPlayed,
      wins: data.wins,
      bestDungeonFloor: data.bestDungeonFloor,
      selectedHeroId: data.selectedHeroId,
      selectedModeId: data.selectedModeId,
      selectedArenaId: data.selectedArenaId,
      selectedPetId: data.selectedPetId === '' ? null : data.selectedPetId,
      ownedAuraIds: data.ownedAuraIds,
      earnedStarterPerkIds: data.earnedStarterPerkIds,
      equippedStarterPerkIds: data.equippedStarterPerkIds,
      claimedTrophyMilestones: data.claimedTrophyMilestones,
      muted: data.muted,
      settings: data.settings,
      heroes: data.heroes,
      pets: data.pets,
      gear: data.gear,
      stones: data.stones,
      quests: data.quests,
    } as Partial<SaveData>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudProgress(
  user: User,
  save: SaveData,
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const lbPath = `leaderboard/${uid}`;

  // Prepare strictly blueprint-compliant native Map/List payloads (no shadow fields)
  const mutableSaveFields = {
    gold: Math.min(100000000, Math.max(0, Math.floor(save.gold))),
    gems: Math.min(10000000, Math.max(0, Math.floor(save.gems))),
    trophies: Math.min(10000000, Math.max(0, Math.floor(save.trophies))),
    accountLevel: Math.min(30, Math.max(1, Math.floor(save.accountLevel))),
    accountXp: Math.min(10000000, Math.max(0, Math.floor(save.accountXp))),
    matchesPlayed: Math.min(1000000, Math.max(0, Math.floor(save.matchesPlayed))),
    wins: Math.min(1000000, Math.max(0, Math.floor(save.wins))),
    bestDungeonFloor: Math.min(5, Math.max(0, Math.floor(save.bestDungeonFloor))),
    selectedHeroId: save.selectedHeroId,
    selectedModeId: save.selectedModeId,
    selectedArenaId: save.selectedArenaId,
    selectedPetId: save.selectedPetId ?? '',
    ownedAuraIds: save.ownedAuraIds.slice(0, 32),
    earnedStarterPerkIds: save.earnedStarterPerkIds.slice(0, 32),
    equippedStarterPerkIds: save.equippedStarterPerkIds.slice(0, 8),
    claimedTrophyMilestones: save.claimedTrophyMilestones.slice(0, 32),
    muted: Boolean(save.muted),
    settings: { ...save.settings },
    heroes: { ...save.heroes },
    pets: { ...save.pets },
    gear: { ...save.gear },
    stones: { ...save.stones },
    quests: { ...save.quests },
    updatedAt: serverTimestamp(),
  };

  try {
    const userRef = doc(db, 'users', uid);
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      await updateDoc(userRef, mutableSaveFields);
    } else {
      await setDoc(userRef, {
        ownerId: uid,
        ...mutableSaveFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const awakenedCount = Object.values(save.heroes).filter((h) => Boolean(h.awakened)).length;
  const mutableLbFields = {
    isPublic: true,
    displayName: sanitizeDisplayName(user.displayName),
    trophies: Math.min(10000000, Math.max(0, Math.floor(save.trophies))),
    accountLevel: Math.min(30, Math.max(1, Math.floor(save.accountLevel))),
    wins: Math.min(1000000, Math.max(0, Math.floor(save.wins))),
    bestDungeonFloor: Math.min(5, Math.max(0, Math.floor(save.bestDungeonFloor))),
    favoriteHeroId: save.selectedHeroId,
    awakenedCount,
    updatedAt: serverTimestamp(),
  };

  try {
    const lbRef = doc(db, 'leaderboard', uid);
    const existingLb = await getDoc(lbRef);
    if (existingLb.exists()) {
      await updateDoc(lbRef, mutableLbFields);
    } else {
      await setDoc(lbRef, {
        uid,
        ...mutableLbFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export function subscribeGlobalLeaderboard(
  onUpdate: (entries: GlobalLeaderboardEntry[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GlobalLeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          uid: String(d.uid ?? docSnap.id),
          displayName: String(d.displayName ?? 'Vânător'),
          trophies: Number(d.trophies ?? 0),
          accountLevel: Number(d.accountLevel ?? 1),
          wins: Number(d.wins ?? 0),
          bestDungeonFloor: Number(d.bestDungeonFloor ?? 0),
          favoriteHeroId: (d.favoriteHeroId as HeroId) ?? 'kael',
          awakenedCount: Number(d.awakenedCount ?? 0),
        });
      });
      list.sort((a, b) => b.trophies - a.trophies);
      onUpdate(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}
