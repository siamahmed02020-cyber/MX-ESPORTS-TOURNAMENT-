import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { handleFirestoreError, OperationType } from './utils';

export async function createNotification({
  userId,
  title,
  message,
  type,
  link
}: {
  userId: string;
  title: string;
  message: string;
  type: 'match' | 'registration' | 'update' | 'system';
  link?: string;
}) {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId,
      title,
      message,
      type,
      isRead: false,
      link: link || null,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notifications', auth);
  }
}

export async function createAdminNotification({
  title,
  message,
  type,
  link
}: {
  title: string;
  message: string;
  type: 'match' | 'registration' | 'update' | 'system';
  link?: string;
}) {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: 'ADMIN',
      title,
      message,
      type,
      isRead: false,
      link: link || null,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notifications', auth);
  }
}
