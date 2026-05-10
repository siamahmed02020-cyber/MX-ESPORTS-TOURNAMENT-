import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  code?: string;
  friendlyMessage: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, auth: any) {
  const firebaseError = error as any;
  const code = firebaseError?.code || 'unknown';
  const message = error instanceof Error ? error.message : String(error);

  let friendlyMessage = 'An unexpected error occurred. Please try again.';

  switch (code) {
    case 'permission-denied':
      friendlyMessage = 'You do not have permission to perform this action. If you recently logged in, try refreshing.';
      break;
    case 'unauthenticated':
      friendlyMessage = 'Your session has expired. Please log in again.';
      break;
    case 'unavailable':
      friendlyMessage = 'The service is temporarily unavailable. Check your internet connection.';
      break;
    case 'not-found':
      friendlyMessage = 'The requested resource could not be found.';
      break;
    case 'already-exists':
      friendlyMessage = 'This item already exists.';
      break;
    case 'resource-exhausted':
      friendlyMessage = 'Quota exceeded. Please try again later.';
      break;
    case 'deadline-exceeded':
      friendlyMessage = 'The operation took too long. Please try again.';
      break;
  }

  const errInfo: FirestoreErrorInfo = {
    error: message,
    code,
    friendlyMessage,
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  if (typeof window !== 'undefined') {
    alert(friendlyMessage);
  }
  
  throw new Error(JSON.stringify(errInfo));
}
