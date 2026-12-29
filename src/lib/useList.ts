import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

// Live list of all records in a collection.
export function useList<T>(name: string): T[] {
  const [rows, setRows] = useState<T[]>([]);
  useEffect(() => onSnapshot(collection(db, name), (s: any) => {
    const list: any[] = [];
    s.forEach((d: any) => list.push({ ...d.data(), id: d.id }));
    setRows(list);
  }), [name]);
  return rows;
}
