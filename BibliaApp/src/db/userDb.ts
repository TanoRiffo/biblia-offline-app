import * as SQLite from 'expo-sqlite';

export interface PeriodStats {
  minutes: number;
  chapters: number;
  daysActive: number;
}

export interface AllStats {
  daily: PeriodStats;
  weekly: PeriodStats;
  monthly: PeriodStats;
  yearly: PeriodStats;
}

export interface SavedVerseCoord {
  book_id: number;
  chapter: number;
  verse: number;
  created_at?: string;
}

export interface VerseNoteRecord {
  book_id: number;
  chapter: number;
  verse: number;
  note_text: string;
  updated_at: string;
}

export interface StudyCollection {
  id: number;
  title: string;
  description: string;
  created_at: string;
  items_count: number;
}

export interface CollectionItemRecord {
  id: number;
  collection_id: number;
  book_id: number;
  chapter: number;
  verse: number;
  item_note: string;
  created_at: string;
}

let userDbInstance: SQLite.SQLiteDatabase | null = null;

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function initUserDb(): Promise<SQLite.SQLiteDatabase> {
  if (userDbInstance) return userDbInstance;

  userDbInstance = await SQLite.openDatabaseAsync('user_data.db');
  await userDbInstance.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS reading_logs (
      date TEXT PRIMARY KEY,
      minutes_read INTEGER DEFAULT 0,
      chapters_read INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS favorites (
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (book_id, chapter, verse)
    );

    CREATE TABLE IF NOT EXISTS verse_notes (
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      note_text TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (book_id, chapter, verse)
    );

    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS collection_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      collection_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      item_note TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(collection_id, book_id, chapter, verse),
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
    );
  `);
  return userDbInstance;
}

// ==================== ESTADÍSTICAS ====================

export async function logReadingMinutes(minutes: number = 1): Promise<void> {
  const db = await initUserDb();
  const today = getTodayDateString();
  await db.runAsync(
    `INSERT INTO reading_logs (date, minutes_read, chapters_read)
     VALUES (?, ?, 0)
     ON CONFLICT(date) DO UPDATE SET minutes_read = minutes_read + ?`,
    [today, minutes, minutes]
  );
}

export async function logChapterRead(): Promise<void> {
  const db = await initUserDb();
  const today = getTodayDateString();
  await db.runAsync(
    `INSERT INTO reading_logs (date, minutes_read, chapters_read)
     VALUES (?, 0, 1)
     ON CONFLICT(date) DO UPDATE SET chapters_read = chapters_read + 1`,
    [today]
  );
}

async function queryPeriod(
  db: SQLite.SQLiteDatabase,
  fromDate: string
): Promise<PeriodStats> {
  const row = await db.getFirstAsync<{
    minutes: number | null;
    chapters: number | null;
    daysActive: number | null;
  }>(
    `SELECT
       COALESCE(SUM(minutes_read), 0) as minutes,
       COALESCE(SUM(chapters_read), 0) as chapters,
       COUNT(*) as daysActive
     FROM reading_logs
     WHERE date >= ?`,
    [fromDate]
  );

  return {
    minutes: row?.minutes ?? 0,
    chapters: row?.chapters ?? 0,
    daysActive: row?.daysActive ?? 0,
  };
}

export async function getReadingStats(): Promise<AllStats> {
  const db = await initUserDb();
  const now = new Date();
  const today = getTodayDateString();
  const weekAgo = getDateDaysAgo(6);
  const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const startOfYear = `${now.getFullYear()}-01-01`;

  const [daily, weekly, monthly, yearly] = await Promise.all([
    queryPeriod(db, today),
    queryPeriod(db, weekAgo),
    queryPeriod(db, startOfMonth),
    queryPeriod(db, startOfYear),
  ]);

  return { daily, weekly, monthly, yearly };
}

// ==================== FAVORITOS ====================

export async function toggleFavoriteVerse(
  bookId: number,
  chapter: number,
  verse: number
): Promise<boolean> {
  const db = await initUserDb();
  const existing = await db.getFirstAsync<{ book_id: number }>(
    'SELECT book_id FROM favorites WHERE book_id = ? AND chapter = ? AND verse = ?',
    [bookId, chapter, verse]
  );

  if (existing) {
    await db.runAsync(
      'DELETE FROM favorites WHERE book_id = ? AND chapter = ? AND verse = ?',
      [bookId, chapter, verse]
    );
    return false;
  } else {
    await db.runAsync(
      'INSERT INTO favorites (book_id, chapter, verse) VALUES (?, ?, ?)',
      [bookId, chapter, verse]
    );
    return true;
  }
}

export async function getChapterFavorites(
  bookId: number,
  chapter: number
): Promise<number[]> {
  const db = await initUserDb();
  const rows = await db.getAllAsync<{ verse: number }>(
    'SELECT verse FROM favorites WHERE book_id = ? AND chapter = ?',
    [bookId, chapter]
  );
  return rows.map((r) => r.verse);
}

export async function getAllFavorites(): Promise<SavedVerseCoord[]> {
  const db = await initUserDb();
  return db.getAllAsync<SavedVerseCoord>(
    'SELECT book_id, chapter, verse, created_at FROM favorites ORDER BY created_at DESC'
  );
}

// ==================== NOTAS DE VERSÍCULOS ====================

export async function saveVerseNote(
  bookId: number,
  chapter: number,
  verse: number,
  noteText: string
): Promise<void> {
  const db = await initUserDb();
  const clean = noteText.trim();

  if (!clean) {
    await db.runAsync(
      'DELETE FROM verse_notes WHERE book_id = ? AND chapter = ? AND verse = ?',
      [bookId, chapter, verse]
    );
    return;
  }

  await db.runAsync(
    `INSERT INTO verse_notes (book_id, chapter, verse, note_text, updated_at)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(book_id, chapter, verse)
     DO UPDATE SET note_text = ?, updated_at = CURRENT_TIMESTAMP`,
    [bookId, chapter, verse, clean, clean]
  );
}

export async function getChapterNotes(
  bookId: number,
  chapter: number
): Promise<Record<number, string>> {
  const db = await initUserDb();
  const rows = await db.getAllAsync<{ verse: number; note_text: string }>(
    'SELECT verse, note_text FROM verse_notes WHERE book_id = ? AND chapter = ?',
    [bookId, chapter]
  );
  const map: Record<number, string> = {};
  for (const r of rows) {
    map[r.verse] = r.note_text;
  }
  return map;
}

export async function getAllNotes(): Promise<VerseNoteRecord[]> {
  const db = await initUserDb();
  return db.getAllAsync<VerseNoteRecord>(
    'SELECT book_id, chapter, verse, note_text, updated_at FROM verse_notes ORDER BY updated_at DESC'
  );
}

// ==================== COLECCIONES (CARPETAS) ====================

export async function getCollections(): Promise<StudyCollection[]> {
  const db = await initUserDb();
  return db.getAllAsync<StudyCollection>(
    `SELECT c.id, c.title, c.description, c.created_at,
            COUNT(ci.id) as items_count
     FROM collections c
     LEFT JOIN collection_items ci ON ci.collection_id = c.id
     GROUP BY c.id
     ORDER BY c.created_at DESC`
  );
}

export async function createCollection(
  title: string,
  description: string = ''
): Promise<number> {
  const db = await initUserDb();
  const res = await db.runAsync(
    'INSERT INTO collections (title, description) VALUES (?, ?)',
    [title.trim(), description.trim()]
  );
  return res.lastInsertRowId;
}

export async function updateCollection(
  id: number,
  title: string,
  description: string
): Promise<void> {
  const db = await initUserDb();
  await db.runAsync(
    'UPDATE collections SET title = ?, description = ? WHERE id = ?',
    [title.trim(), description.trim(), id]
  );
}

export async function deleteCollection(id: number): Promise<void> {
  const db = await initUserDb();
  await db.runAsync('DELETE FROM collections WHERE id = ?', [id]);
}

export async function addOrUpdateVerseInCollection(
  collectionId: number,
  bookId: number,
  chapter: number,
  verse: number,
  itemNote: string = ''
): Promise<void> {
  const db = await initUserDb();
  await db.runAsync(
    `INSERT INTO collection_items (collection_id, book_id, chapter, verse, item_note)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(collection_id, book_id, chapter, verse)
     DO UPDATE SET item_note = ?`,
    [collectionId, bookId, chapter, verse, itemNote.trim(), itemNote.trim()]
  );
}

export async function removeVerseFromCollection(itemId: number): Promise<void> {
  const db = await initUserDb();
  await db.runAsync('DELETE FROM collection_items WHERE id = ?', [itemId]);
}

export async function getCollectionItems(
  collectionId: number
): Promise<CollectionItemRecord[]> {
  const db = await initUserDb();
  return db.getAllAsync<CollectionItemRecord>(
    `SELECT id, collection_id, book_id, chapter, verse, item_note, created_at
     FROM collection_items
     WHERE collection_id = ?
     ORDER BY id ASC`,
    [collectionId]
  );
}

export async function getVerseCollectionIds(
  bookId: number,
  chapter: number,
  verse: number
): Promise<number[]> {
  const db = await initUserDb();
  const rows = await db.getAllAsync<{ collection_id: number }>(
    'SELECT collection_id FROM collection_items WHERE book_id = ? AND chapter = ? AND verse = ?',
    [bookId, chapter, verse]
  );
  return rows.map((r) => r.collection_id);
}