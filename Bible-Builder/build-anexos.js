const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const APP_DIR = path.resolve(__dirname, '..', 'BibliaApp');
const APP_ASSETS_DIR = path.join(APP_DIR, 'assets');
const APP_ANEXOS_IMG_DIR = path.join(APP_ASSETS_DIR, 'anexos');
const APP_DB_PATH = path.join(APP_ASSETS_DIR, 'anexos.db');
const APP_MANIFEST_PATH = path.join(APP_DIR, 'src', 'data', 'anexosImages.ts');

const ANEXOS_SRC_DIR = path.join(__dirname, 'anexos');
const RAW_IMG_DIR = path.join(ANEXOS_SRC_DIR, 'raw-images');
const CATALOG_PATH = path.join(ANEXOS_SRC_DIR, 'catalog.json');
const RESOLVED_PATH = path.join(ANEXOS_SRC_DIR, 'resolved-sources.json');

const BOOKS_MAP = {
  GEN: [1, 'Génesis'], EXO: [2, 'Éxodo'], LEV: [3, 'Levítico'], NUM: [4, 'Números'],
  DEU: [5, 'Deuteronomio'], JOS: [6, 'Josué'], JDG: [7, 'Jueces'], RUT: [8, 'Rut'],
  '1SA': [9, '1 Samuel'], '2SA': [10, '2 Samuel'], '1KI': [11, '1 Reyes'], '2KI': [12, '2 Reyes'],
  '1CH': [13, '1 Crónicas'], '2CH': [14, '2 Crónicas'], EZR: [15, 'Esdras'], NEH: [16, 'Nehemías'],
  EST: [17, 'Ester'], JOB: [18, 'Job'], PSA: [19, 'Salmos'], PRO: [20, 'Proverbios'],
  ECC: [21, 'Eclesiastés'], SNG: [22, 'Cantares'], ISA: [23, 'Isaías'], JER: [24, 'Jeremías'],
  LAM: [25, 'Lamentaciones'], EZK: [26, 'Ezequiel'], DAN: [27, 'Daniel'], HOS: [28, 'Oseas'],
  JOL: [29, 'Joel'], AMO: [30, 'Amós'], OBA: [31, 'Abdías'], JON: [32, 'Jonás'],
  MIC: [33, 'Miqueas'], NAM: [34, 'Nahúm'], HAB: [35, 'Habacuc'], ZEP: [36, 'Sofonías'],
  HAG: [37, 'Hageo'], ZEC: [38, 'Zacarías'], MAL: [39, 'Malaquías'], MAT: [40, 'Mateo'],
  MRK: [41, 'Marcos'], LUK: [42, 'Lucas'], JHN: [43, 'Juan'], ACT: [44, 'Hechos'],
  ROM: [45, 'Romanos'], '1CO': [46, '1 Corintios'], '2CO': [47, '2 Corintios'], GAL: [48, 'Gálatas'],
  EPH: [49, 'Efesios'], PHP: [50, 'Filipenses'], COL: [51, 'Colosenses'], '1TH': [52, '1 Tesalonicenses'],
  '2TH': [53, '2 Tesalonicenses'], '1TI': [54, '1 Timoteo'], '2TI': [55, '2 Timoteo'], TIT: [56, 'Tito'],
  PHM: [57, 'Filemón'], HEB: [58, 'Hebreos'], JAS: [59, 'Santiago'], '1PE': [60, '1 Pedro'],
  '2PE': [61, '2 Pedro'], '1JN': [62, '1 Juan'], '2JN': [63, '2 Juan'], '3JN': [64, '3 Juan'],
  JUD: [65, 'Judas'], REV: [66, 'Apocalipsis'],
};

function parseVerseRef(refStr) {
  const match = refStr.trim().match(/^([1-3]?[A-Z]{2,3})\s+(\d+):(\d+)(?:-(\d+))?$/i);
  if (!match) {
    throw new Error(`Formato de versículo inválido: "${refStr}". Usá ej: "DAN 2:31-45"`);
  }
  const code = match[1].toUpperCase();
  const bookInfo = BOOKS_MAP[code];
  if (!bookInfo) {
    throw new Error(`Código de libro desconocido: "${code}" en "${refStr}"`);
  }
  const chapter = parseInt(match[2], 10);
  const verseStart = parseInt(match[3], 10);
  const verseEnd = match[4] ? parseInt(match[4], 10) : verseStart;

  return {
    bookId: bookInfo[0],
    bookName: bookInfo[1],
    chapter,
    verseStart,
    verseEnd,
  };
}

function build() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const resolvedSources = fs.existsSync(RESOLVED_PATH)
    ? JSON.parse(fs.readFileSync(RESOLVED_PATH, 'utf8'))
    : {};

  if (!fs.existsSync(APP_ANEXOS_IMG_DIR)) {
    fs.mkdirSync(APP_ANEXOS_IMG_DIR, { recursive: true });
  }

  for (const oldFile of fs.readdirSync(APP_ANEXOS_IMG_DIR)) {
    fs.unlinkSync(path.join(APP_ANEXOS_IMG_DIR, oldFile));
  }

  if (fs.existsSync(APP_DB_PATH)) {
    fs.unlinkSync(APP_DB_PATH);
  }

  const db = new Database(APP_DB_PATH);
  db.exec(`
    CREATE TABLE anexos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      period TEXT,
      summary TEXT NOT NULL,
      details TEXT NOT NULL,
      image_filename TEXT NOT NULL,
      source_name TEXT,
      source_url TEXT
    );

    CREATE TABLE anexo_verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anexo_id TEXT NOT NULL,
      book_id INTEGER NOT NULL,
      book_name TEXT NOT NULL,
      chapter INTEGER NOT NULL,
      verse_start INTEGER NOT NULL,
      verse_end INTEGER NOT NULL,
      FOREIGN KEY (anexo_id) REFERENCES anexos(id) ON DELETE CASCADE
    );

    CREATE INDEX idx_anexo_verses_lookup
      ON anexo_verses (book_id, chapter, verse_start, verse_end);
  `);

  const insertAnexo = db.prepare(`
    INSERT INTO anexos (id, title, category, period, summary, details, image_filename, source_name, source_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVerse = db.prepare(`
    INSERT INTO anexo_verses (anexo_id, book_id, book_name, chapter, verse_start, verse_end)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const copiedImages = [];

  const runTx = db.transaction(() => {
    for (const item of catalog) {
      const srcImg = path.join(RAW_IMG_DIR, item.image);
      if (!fs.existsSync(srcImg)) {
        console.log(`⚠️  Saltando "${item.id}": no existe anexos/raw-images/${item.image}`);
        continue;
      }

      const destImg = path.join(APP_ANEXOS_IMG_DIR, item.image);
      fs.copyFileSync(srcImg, destImg);
      copiedImages.push(item.image);

      const autoSource = resolvedSources[item.image] || {};
      const sourceName = item.sourceName || autoSource.sourceName || 'Archivo Histórico Bíblico';
      const sourceUrl = item.sourceUrl || autoSource.sourceUrl || '';

      insertAnexo.run(
        item.id,
        item.title,
        item.category,
        item.period || '',
        item.summary,
        item.details,
        item.image,
        sourceName,
        sourceUrl
      );

      for (const vStr of item.verses) {
        const parsed = parseVerseRef(vStr);
        insertVerse.run(
          item.id,
          parsed.bookId,
          parsed.bookName,
          parsed.chapter,
          parsed.verseStart,
          parsed.verseEnd
        );
      }
    }
  });

  runTx();
  db.close();

  const buildVersion = Date.now().toString();
  const requireLines = copiedImages
    .map((img) => `  '${img}': require('../../assets/anexos/${img}'),`)
    .join('\n');

  const manifestContent = `// ARCHIVO GENERADO AUTOMÁTICAMENTE POR Bible-Builder/build-anexos.js
import { ImageSourcePropType } from 'react-native';

export const ANEXOS_DB_VERSION = '${buildVersion}';

export const ANEXO_IMAGES: Record<string, ImageSourcePropType> = {
${requireLines}
};
`;

  fs.writeFileSync(APP_MANIFEST_PATH, manifestContent, 'utf8');
  console.log(`\n🎉 Listo: ${copiedImages.length} anexos compilados con sus fuentes en BibliaApp/assets/anexos.db.`);
}

build();