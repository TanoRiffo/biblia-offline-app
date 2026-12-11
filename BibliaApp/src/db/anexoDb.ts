import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ANEXOS_DB_VERSION } from '../data/anexosImages';

export interface LinkedVerse {
  book_id: number;
  book_name: string;
  chapter: number;
  verse_start: number;
  verse_end: number;
}

export interface AnexoRecord {
  id: string;
  title: string;
  category: string;
  period: string;
  summary: string;
  details: string;
  image_filename: string;
  source_name: string;
  source_url: string;
  linkedVerses: LinkedVerse[];
}

let anexosDbInstance: SQLite.SQLiteDatabase | null = null;
const VERSION_KEY = '@anexos_db_version';

export async function initAnexosDb(): Promise<SQLite.SQLiteDatabase> {
  if (anexosDbInstance) return anexosDbInstance;

  const dbName = 'anexos.db';
  const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
  const dbPath = `${sqliteDir}/${dbName}`;

  const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
  }

  const savedVersion = await AsyncStorage.getItem(VERSION_KEY);
  const fileInfo = await FileSystem.getInfoAsync(dbPath);

  if (!fileInfo.exists || fileInfo.size < 4096 || savedVersion !== ANEXOS_DB_VERSION) {
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(dbPath, { idempotent: true });
    }
    const asset = Asset.fromModule(require('../../assets/anexos.db'));
    await asset.downloadAsync();
    if (!asset.localUri) {
      throw new Error('No se pudo cargar el asset anexos.db');
    }
    await FileSystem.copyAsync({ from: asset.localUri, to: dbPath });
    await AsyncStorage.setItem(VERSION_KEY, ANEXOS_DB_VERSION);
  }

  anexosDbInstance = await SQLite.openDatabaseAsync(dbName, undefined, sqliteDir);
  return anexosDbInstance;
}

async function attachVerses(
  db: SQLite.SQLiteDatabase,
  rows: Omit<AnexoRecord, 'linkedVerses'>[]
): Promise<AnexoRecord[]> {
  const result: AnexoRecord[] = [];
  for (const row of rows) {
    const linkedVerses = await db.getAllAsync<LinkedVerse>(
      `SELECT book_id, book_name, chapter, verse_start, verse_end
       FROM anexo_verses
       WHERE anexo_id = ?`,
      [row.id]
    );
    result.push({ ...row, linkedVerses });
  }
  return result;
}

export async function getAllAnexos(
  category: string = 'ALL',
  searchQuery: string = ''
): Promise<AnexoRecord[]> {
  const db = await initAnexosDb();
  const clean = searchQuery.trim();
  const conditions: string[] = [];
  const params: any[] = [];

  if (category !== 'ALL') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (clean.length > 0) {
    conditions.push('(title LIKE ? OR summary LIKE ? OR details LIKE ?)');
    const pattern = `%${clean}%`;
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db.getAllAsync<Omit<AnexoRecord, 'linkedVerses'>>(
    `SELECT id, title, category, period, summary, details, image_filename, source_name, source_url
     FROM anexos
     ${whereClause}`,
    params
  );

  return attachVerses(db, rows);
}

export async function getAnexosForVerse(
  bookId: number,
  chapter: number,
  verse: number
): Promise<AnexoRecord[]> {
  const db = await initAnexosDb();
  const rows = await db.getAllAsync<Omit<AnexoRecord, 'linkedVerses'>>(
    `SELECT DISTINCT a.id, a.title, a.category, a.period, a.summary, a.details, a.image_filename, a.source_name, a.source_url
     FROM anexos a
     JOIN anexo_verses av ON av.anexo_id = a.id
     WHERE av.book_id = ? AND av.chapter = ? AND av.verse_start <= ? AND av.verse_end >= ?`,
    [bookId, chapter, verse, verse]
  );

  return attachVerses(db, rows);
}
export async function getAnexosForChapter(
  bookId: number,
  chapter: number
): Promise<Record<number, AnexoRecord[]>> {
  const db = await initAnexosDb();
  const rows = await db.getAllAsync<
    Omit<AnexoRecord, 'linkedVerses'> & { verse_start: number; verse_end: number }
  >(
    `SELECT a.id, a.title, a.category, a.period, a.summary, a.details,
            a.image_filename, a.source_name, a.source_url,
            av.verse_start, av.verse_end
     FROM anexos a
     JOIN anexo_verses av ON av.anexo_id = a.id
     WHERE av.book_id = ? AND av.chapter = ?`,
    [bookId, chapter]
  );

  if (rows.length === 0) return {};

  const uniqueMap = new Map<string, AnexoRecord>();
  for (const r of rows) {
    if (!uniqueMap.has(r.id)) {
      const linkedVerses = await db.getAllAsync<LinkedVerse>(
        `SELECT book_id, book_name, chapter, verse_start, verse_end
         FROM anexo_verses
         WHERE anexo_id = ?`,
        [r.id]
      );
      const { verse_start, verse_end, ...base } = r;
      uniqueMap.set(r.id, { ...base, linkedVerses });
    }
  }

  const byVerse: Record<number, AnexoRecord[]> = {};
  for (const r of rows) {
    const record = uniqueMap.get(r.id)!;
    for (let v = r.verse_start; v <= r.verse_end; v++) {
      if (!byVerse[v]) byVerse[v] = [];
      if (!byVerse[v].some((existing) => existing.id === record.id)) {
        byVerse[v].push(record);
      }
    }
  }

  return byVerse;
}
