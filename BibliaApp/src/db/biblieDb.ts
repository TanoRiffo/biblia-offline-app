import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BIBLIA_DB_VERSION } from '../data/bibliaMeta';

export interface DailyVerse {
  book_id: number;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface Version {
  id: number;
  code: string;
  name: string;
}

export interface Book {
  id: number;
  usfm_code: string;
  testament: 'AT' | 'NT';
  name: string;
  chapters_count: number;
}

export interface Verse {
  id: number;
  verse: number;
  text: string;
  headings: string[];
  footnotes: string[];
  crossRefs: string[];
}

export interface SearchResult {
  id: number;
  book_id: number;
  book_name: string;
  testament: 'AT' | 'NT';
  chapter: number;
  verse: number;
  text: string;
}

export interface VerseRef {
  bookId: number;
  chapter: number;
  verse: number;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;
const BIBLIA_VERSION_KEY = '@biblia_db_version';

// Cachés en memoria para evitar consultas repetidas
const nativeHeadingsCache = new Map<number, boolean>();
const dailyVerseCache = new Map<string, DailyVerse>();

export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;

  const dbName = 'biblia.db';
  const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
  const dbPath = `${sqliteDir}/${dbName}`;

  const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
  }

  const savedVersion = await AsyncStorage.getItem(BIBLIA_VERSION_KEY);
  const fileInfo = await FileSystem.getInfoAsync(dbPath);

  if (!fileInfo.exists || fileInfo.size < 10000 || savedVersion !== BIBLIA_DB_VERSION) {
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(dbPath, { idempotent: true });
    }
    const asset = Asset.fromModule(require('../../assets/biblia.db'));
    await asset.downloadAsync();
    if (!asset.localUri) {
      throw new Error('No se pudo descargar el asset biblia.db');
    }
    await FileSystem.copyAsync({ from: asset.localUri, to: dbPath });
    await AsyncStorage.setItem(BIBLIA_VERSION_KEY, BIBLIA_DB_VERSION);
  }

  dbInstance = await SQLite.openDatabaseAsync(dbName, undefined, sqliteDir);

  // Activar caché en memoria e índices para consultas instantáneas
  await dbInstance.execAsync(`
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -8000;
    CREATE INDEX IF NOT EXISTS idx_footnotes_lookup ON footnotes (version_id, book_id, chapter);
    CREATE INDEX IF NOT EXISTS idx_xrefs_lookup ON cross_refs (version_id, book_id, chapter);
  `);

  return dbInstance;
}

export async function getVersions(): Promise<Version[]> {
  const db = await initDatabase();
  return db.getAllAsync<Version>('SELECT id, code, name FROM versions ORDER BY id');
}

export async function getBooks(): Promise<Book[]> {
  const db = await initDatabase();
  return db.getAllAsync<Book>(
    'SELECT id, code as usfm_code, testament, name, chapters_count FROM books ORDER BY id'
  );
}

async function versionHasNativeHeadings(
  db: SQLite.SQLiteDatabase,
  versionId: number
): Promise<boolean> {
  const cached = nativeHeadingsCache.get(versionId);
  if (cached !== undefined) return cached;

  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM headings WHERE version_id = ? LIMIT 1',
    [versionId]
  );
  const result = !!row;
  nativeHeadingsCache.set(versionId, result);
  return result;
}

export async function getChapterContent(
  versionId: number,
  bookId: number,
  chapter: number
): Promise<Verse[]> {
  const db = await initDatabase();
  const hasNativeHeadings = await versionHasNativeHeadings(db, versionId);

  const [versesRows, headingRows, footnoteRows, xrefRows] = await Promise.all([
    db.getAllAsync<{ id: number; verse: number; text: string }>(
      'SELECT id, verse, text FROM verses WHERE version_id = ? AND book_id = ? AND chapter = ? ORDER BY verse ASC',
      [versionId, bookId, chapter]
    ),
    hasNativeHeadings
      ? db.getAllAsync<{ verse: number; title: string }>(
          'SELECT verse, title FROM headings WHERE version_id = ? AND book_id = ? AND chapter = ? ORDER BY id ASC',
          [versionId, bookId, chapter]
        )
      : db.getAllAsync<{ verse: number; title: string }>(
          'SELECT verse, title FROM headings WHERE version_id IS NULL AND book_id = ? AND chapter = ? ORDER BY id ASC',
          [bookId, chapter]
        ),
    db.getAllAsync<{ verse: number; text: string }>(
      'SELECT verse, text FROM footnotes WHERE version_id = ? AND book_id = ? AND chapter = ? ORDER BY id ASC',
      [versionId, bookId, chapter]
    ),
    db.getAllAsync<{ verse: number; ref_text: string }>(
      'SELECT verse, ref_text FROM cross_refs WHERE version_id = ? AND book_id = ? AND chapter = ? ORDER BY id ASC',
      [versionId, bookId, chapter]
    ),
  ]);

  return versesRows.map((v) => ({
    id: v.id,
    verse: v.verse,
    text: v.text,
    headings: headingRows.filter((h) => h.verse === v.verse).map((h) => h.title),
    footnotes: footnoteRows.filter((f) => f.verse === v.verse).map((f) => f.text),
    crossRefs: xrefRows.filter((x) => x.verse === v.verse).map((x) => x.ref_text),
  }));
}

export async function searchVersesByKeyword(
  versionId: number,
  keyword: string,
  testament: 'ALL' | 'AT' | 'NT' = 'ALL',
  limit: number = 80
): Promise<SearchResult[]> {
  const clean = keyword.trim();
  if (clean.length < 2) return [];

  const db = await initDatabase();
  const pattern = `%${clean}%`;

  if (testament === 'ALL') {
    return db.getAllAsync<SearchResult>(
      `SELECT v.id, v.book_id, b.name as book_name, b.testament, v.chapter, v.verse, v.text
       FROM verses v
       JOIN books b ON b.id = v.book_id
       WHERE v.version_id = ? AND v.text LIKE ?
       ORDER BY v.book_id, v.chapter, v.verse
       LIMIT ?`,
      [versionId, pattern, limit]
    );
  }

  return db.getAllAsync<SearchResult>(
    `SELECT v.id, v.book_id, b.name as book_name, b.testament, v.chapter, v.verse, v.text
     FROM verses v
     JOIN books b ON b.id = v.book_id
     WHERE v.version_id = ? AND b.testament = ? AND v.text LIKE ?
     ORDER BY v.book_id, v.chapter, v.verse
     LIMIT ?`,
    [versionId, testament, pattern, limit]
  );
}

export async function getVersesByRefs(
  versionId: number,
  refs: VerseRef[]
): Promise<SearchResult[]> {
  if (refs.length === 0) return [];
  const db = await initDatabase();

  const results: SearchResult[] = [];
  for (const ref of refs) {
    const row = await db.getFirstAsync<SearchResult>(
      `SELECT v.id, v.book_id, b.name as book_name, b.testament, v.chapter, v.verse, v.text
       FROM verses v
       JOIN books b ON b.id = v.book_id
       WHERE v.version_id = ? AND v.book_id = ? AND v.chapter = ? AND v.verse = ?`,
      [versionId, ref.bookId, ref.chapter, ref.verse]
    );
    if (row) results.push(row);
  }

  return results;
}

export async function getVerseOfTheDay(versionId: number): Promise<DailyVerse | null> {
  const now = new Date();
  const dateKey = `${versionId}-${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const cached = dailyVerseCache.get(dateKey);
  if (cached) return cached;

  const db = await initDatabase();

  // Rango O(1) sobre el índice primario en lugar de COUNT(*) + OFFSET
  const bounds = await db.getFirstAsync<{ min_id: number | null; max_id: number | null }>(
    'SELECT MIN(id) as min_id, MAX(id) as max_id FROM verses WHERE version_id = ?',
    [versionId]
  );

  if (!bounds || bounds.min_id == null || bounds.max_id == null) return null;

  const range = bounds.max_id - bounds.min_id + 1;
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const targetId = bounds.min_id + (((seed * 1103515245 + 12345) >>> 0) % range);

  const row = await db.getFirstAsync<DailyVerse>(
    `SELECT v.book_id, b.name as book_name, v.chapter, v.verse, v.text
     FROM verses v
     JOIN books b ON b.id = v.book_id
     WHERE v.version_id = ? AND v.id >= ?
     ORDER BY v.id ASC
     LIMIT 1`,
    [versionId, targetId]
  );

  if (row) {
    dailyVerseCache.set(dateKey, row);
  }

  return row ?? null;
}
