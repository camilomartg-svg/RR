import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const TOKEN_STORAGE_KEY = 'ruxa_drive_access_token_v1';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

let cachedAccessToken: string | null = null;
try {
  cachedAccessToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
} catch {
  cachedAccessToken = null;
}

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function initAuth(
  onSignIn: (user: User) => void,
  onSignOut: () => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      onSignIn(user);
    } else {
      cachedAccessToken = null;
      try {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      onSignOut();
    }
  });
}

export async function googleSignIn(): Promise<{ user: User; accessToken?: string } | null> {
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/drive.readonly');
  provider.setCustomParameters({ prompt: 'select_account' });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;
  if (accessToken) {
    cachedAccessToken = accessToken;
    try {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    } catch {
      // ignore storage errors
    }
  }
  return { user: result.user, accessToken };
}

export async function logout(): Promise<void> {
  cachedAccessToken = null;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  await signOut(auth);
}
