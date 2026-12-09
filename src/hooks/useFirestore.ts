import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  DocumentData,
  QueryDocumentSnapshot,
  DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
export function useFirestore<T extends { id?: string }>(collectionName: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
    const unsub = onSnapshot(collection(db, collectionName), (snapshot) => {
      const data = snapshot.docs.map((docSnap: QueryDocumentSnapshot<DocumentData>) => {
        return {
          id: docSnap.id,
          ...(docSnap.data() as Omit<T, 'id'>),
        } as T;
      });
      setItems(data);
      setLoading(false);
    }, (err) => {
      console.error(`Error loading ${collectionName}:`, err);
      setError(true);
      setLoading(false);
    });

    return () => unsub();
  }, [collectionName]);

  const add = useCallback(async (item: Omit<T, 'id'>) => {
    await addDoc(collection(db, collectionName), item);
  }, [collectionName]);

  const update = useCallback(async (id: string, item: Partial<Omit<T, 'id'>>) => {
    const docRef = doc(db, collectionName, id);
    await updateDoc(docRef, item);
  }, [collectionName]);

  const remove = useCallback(async (id: string) => {
    await deleteDoc(doc(db, collectionName, id));
  }, [collectionName]);

  // Stable across renders, so pages can safely list it as an effect dependency.
  const getSingle = useCallback(async (id: string): Promise<T | null> => {
    const docRef = doc(db, collectionName, id);
    const docSnap: DocumentSnapshot<DocumentData> = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...(docSnap.data() as Omit<T, 'id'>),
      } as T;
    }
    return null;
  }, [collectionName]);

  return { items, loading, error, add, update, remove, getSingle };
}
