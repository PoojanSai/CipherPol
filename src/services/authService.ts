import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import type { UserAccount } from '../types/verification';

export function mapFirebaseUser(firebaseUser: User, plan: 'free' | 'pro' = 'free'): UserAccount {
  const email = firebaseUser.email ?? '';
  const fallbackName = email
    ? email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
    : 'Researcher';

  return {
    id: firebaseUser.uid,
    name: firebaseUser.displayName?.trim() || fallbackName,
    email,
    emailVerified: firebaseUser.emailVerified,
    providerId: firebaseUser.providerData[0]?.providerId ?? 'password',
    plan,
    signedInAt: firebaseUser.metadata.lastSignInTime || new Date().toISOString(),
  };
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please double-check your credentials or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or resetting your password.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters with a mix of letters and numbers.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can use Google Sign-In right now, or enable Email/Password in your Firebase project settings.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign back in before permanently deleting your account.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<UserAccount> {
  const cred = await signInWithPopup(auth, googleProvider);
  return mapFirebaseUser(cred.user);
}

export async function registerWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ account: UserAccount; verificationEmailSent: boolean }> {
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );

  if (params.name.trim()) {
    await updateProfile(cred.user, { displayName: params.name.trim() });
  }

  let verificationEmailSent = false;
  try {
    await sendEmailVerification(cred.user);
    verificationEmailSent = true;
  } catch {
    verificationEmailSent = false;
  }

  return {
    account: mapFirebaseUser(cred.user),
    verificationEmailSent,
  };
}

export async function loginWithEmail(email: string, password: string): Promise<UserAccount> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return mapFirebaseUser(cred.user);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user to verify.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function refreshEmailVerificationStatus(): Promise<UserAccount | null> {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  return mapFirebaseUser(auth.currentUser);
}

export async function updateAccountDisplayName(displayName: string): Promise<UserAccount> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user.');
  }
  await updateProfile(auth.currentUser, { displayName: displayName.trim() });
  return mapFirebaseUser(auth.currentUser);
}

export async function deleteAccountUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user to delete.');
  }
  await deleteUser(auth.currentUser);
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}
