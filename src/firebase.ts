import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null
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
testConnection();

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

function clampId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned && VALID_ID_RE.test(cleaned) ? cleaned : fallback;
}

export interface FirestoreUserRecord {
  uid: string;
  name: string;
  email: string;
  bio: string;
  location: string;
  preferredLang: 'en' | 'as';
  photoURL: string;
  role: 'user';
  createdAt: string;
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function syncFirebaseUserProfile(
  fbUser: FirebaseUser,
  defaultLang: 'en' | 'as'
): Promise<FirestoreUserRecord> {
  const uid = fbUser.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const fallbackName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'User')
    .trim()
    .slice(0, 100) || 'User';
  const safeEmail = (fbUser.email || '').trim().slice(0, 200);
  const safePhoto = (fbUser.photoURL || '').trim().slice(0, 500);

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        name: fallbackName,
        bio: '',
        location: 'Assam, India',
        preferredLang: defaultLang,
        photoURL: safePhoto,
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    if (safeEmail) {
      try {
        await setDoc(privateRef, {
          uid,
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privatePath);
      }
    }
    return {
      uid,
      name: fallbackName,
      email: safeEmail,
      bio: '',
      location: 'Assam, India',
      preferredLang: defaultLang,
      photoURL: safePhoto,
      role: 'user',
      createdAt: new Date().toISOString(),
    };
  }

  const data = snap.data();
  const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();

  return {
    uid,
    name: typeof data.name === 'string' && data.name ? data.name : fallbackName,
    email: safeEmail,
    bio: typeof data.bio === 'string' ? data.bio : '',
    location: typeof data.location === 'string' ? data.location : '',
    preferredLang: data.preferredLang === 'as' ? 'as' : 'en',
    photoURL: typeof data.photoURL === 'string' && data.photoURL ? data.photoURL : safePhoto,
    role: 'user',
    createdAt: createdTs,
  };
}

export async function updateFirebaseUserProfile(
  uid: string,
  updates: {
    name: string;
    bio: string;
    location: string;
    preferredLang: 'en' | 'as';
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeName = updates.name.trim().slice(0, 100) || 'User';
  const safeBio = updates.bio.trim().slice(0, 300);
  const safeLocation = updates.location.trim().slice(0, 100);
  const safeLang: 'en' | 'as' = updates.preferredLang === 'as' ? 'as' : 'en';

  try {
    await updateDoc(userRef, {
      name: safeName,
      bio: safeBio,
      location: safeLocation,
      preferredLang: safeLang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function loadFirebaseUserData(uid: string): Promise<{
  favorites: string[];
  history: { id: string; toolSlug: string; summary: string; createdAt: string }[];
}> {
  const favPath = `users/${uid}/favorites`;
  const histPath = `users/${uid}/history`;

  let favDocs;
  try {
    const favQ = query(
      collection(db, 'users', uid, 'favorites'),
      where('uid', '==', uid),
      limit(120)
    );
    favDocs = await getDocs(favQ);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, favPath);
  }

  let histDocs;
  try {
    const histQ = query(
      collection(db, 'users', uid, 'history'),
      where('uid', '==', uid),
      limit(50)
    );
    histDocs = await getDocs(histQ);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, histPath);
  }

  const favorites = favDocs.docs
    .map((d) => String(d.data().toolSlug || d.id))
    .filter(Boolean);

  const history = histDocs.docs
    .map((d) => {
      const data = d.data();
      const createdAt =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString();
      return {
        id: d.id,
        toolSlug: String(data.toolSlug || ''),
        summary: String(data.summary || ''),
        createdAt,
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return { favorites, history };
}

export async function setFirebaseFavorite(
  uid: string,
  toolSlug: string,
  shouldAdd: boolean
): Promise<void> {
  const safeSlug = clampId(toolSlug);
  const path = `users/${uid}/favorites/${safeSlug}`;
  const ref = doc(db, 'users', uid, 'favorites', safeSlug);
  try {
    if (shouldAdd) {
      await setDoc(ref, {
        uid,
        toolSlug: safeSlug,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      shouldAdd ? OperationType.CREATE : OperationType.DELETE,
      path
    );
  }
}

export async function addFirebaseHistoryEntry(
  uid: string,
  toolSlug: string,
  summary: string
): Promise<string> {
  const safeSlug = clampId(toolSlug);
  const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/history/${entryId}`;
  const ref = doc(db, 'users', uid, 'history', entryId);
  try {
    await setDoc(ref, {
      uid,
      toolSlug: safeSlug,
      summary: summary.trim().slice(0, 160),
      createdAt: serverTimestamp(),
    });
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearFirebaseHistory(uid: string): Promise<void> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'history'),
      where('uid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
