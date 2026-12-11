const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, 'data');
const LOCAL_DB_PATH = path.join(__dirname, 'biblia.db');
const UNIVERSAL_HEADINGS_PATH = path.join(DATA_DIR, 'universal-headings.json');

const APP_DIR = path.resolve(__dirname, '..', 'BibliaApp');
const APP_DB_PATH = path.join(APP_DIR, 'assets', 'biblia.db');
const APP_META_PATH = path.join(APP_DIR, 'src', 'data', 'bibliaMeta.ts');

const CANONICAL_BOOKS = [
  [1, 'GEN', 'Génesis', 'AT', ['GEN', 'GN']],
  [2, 'EXO', 'Éxodo', 'AT', ['EXO', 'EX']],
  [3, 'LEV', 'Levítico', 'AT', ['LEV', 'LV']],
  [4, 'NUM', 'Números', 'AT', ['NUM', 'NM']],
  [5, 'DEU', 'Deuteronomio', 'AT', ['DEU', 'DT']],
  [6, 'JOS', 'Josué', 'AT', ['JOS', 'JS']],
  [7, 'JDG', 'Jueces', 'AT', ['JDG', 'JUE']],
  [8, 'RUT', 'Rut', 'AT', ['RUT', 'RT']],
  [9, '1SA', '1 Samuel', 'AT', ['1SA', '1SM', '1S']],
  [10, '2SA', '2 Samuel', 'AT', ['2SA', '2SM', '2S']],
  [11, '1KI', '1 Reyes', 'AT', ['1KI', '1RE', '1R']],
  [12, '2KI', '2 Reyes', 'AT', ['2KI', '2RE', '2R']],
  [13, '1CH', '1 Crónicas', 'AT', ['1CH', '1CR']],
  [14, '2CH', '2 Crónicas', 'AT', ['2CH', '2CR']],
  [15, 'EZR', 'Esdras', 'AT', ['EZR', 'ESD']],
  [16, 'NEH', 'Nehemías', 'AT', ['NEH']],
  [17, 'EST', 'Ester', 'AT', ['EST']],
  [18, 'JOB', 'Job', 'AT', ['JOB']],
  [19, 'PSA', 'Salmos', 'AT', ['PSA', 'SAL']],
  [20, 'PRO', 'Proverbios', 'AT', ['PRO', 'PRV', 'PR']],
  [21, 'ECC', 'Eclesiastés', 'AT', ['ECC', 'ECL', 'EC']],
  [22, 'SNG', 'Cantares', 'AT', ['SNG', 'SOL', 'CNT', 'CT']],
  [23, 'ISA', 'Isaías', 'AT', ['ISA', 'IS']],
  [24, 'JER', 'Jeremías', 'AT', ['JER']],
  [25, 'LAM', 'Lamentaciones', 'AT', ['LAM', 'LM']],
  [26, 'EZK', 'Ezequiel', 'AT', ['EZK', 'EZE', 'EZ']],
  [27, 'DAN', 'Daniel', 'AT', ['DAN', 'DN']],
  [28, 'HOS', 'Oseas', 'AT', ['HOS', 'OSE', 'OS']],
  [29, 'JOL', 'Joel', 'AT', ['JOL', 'JOE', 'JL']],
  [30, 'AMO', 'Amós', 'AT', ['AMO', 'AM']],
  [31, 'OBA', 'Abdías', 'AT', ['OBA', 'ABD']],
  [32, 'JON', 'Jonás', 'AT', ['JON']],
  [33, 'MIC', 'Miqueas', 'AT', ['MIC', 'MIQ', 'MI']],
  [34, 'NAM', 'Nahúm', 'AT', ['NAM', 'NAH']],
  [35, 'HAB', 'Habacuc', 'AT', ['HAB']],
  [36, 'ZEP', 'Sofonías', 'AT', ['ZEP', 'SOF']],
  [37, 'HAG', 'Hageo', 'AT', ['HAG']],
  [38, 'ZEC', 'Zacarías', 'AT', ['ZEC', 'ZAC']],
  [39, 'MAL', 'Malaquías', 'AT', ['MAL']],
  [40, 'MAT', 'Mateo', 'NT', ['MAT', 'MT']],
  [41, 'MRK', 'Marcos', 'NT', ['MRK', 'MAR', 'MR', 'MC']],
  [42, 'LUK', 'Lucas', 'NT', ['LUK', 'LUC', 'LC']],
  [43, 'JHN', 'Juan', 'NT', ['JHN', 'JOH', 'JUA', 'JN']],
  [44, 'ACT', 'Hechos', 'NT', ['ACT', 'HCH']],
  [45, 'ROM', 'Romanos', 'NT', ['ROM', 'RO']],
  [46, '1CO', '1 Corintios', 'NT', ['1CO']],
  [47, '2CO', '2 Corintios', 'NT', ['2CO']],
  [48, 'GAL', 'Gálatas', 'NT', ['GAL', 'GL']],
  [49, 'EPH', 'Efesios', 'NT', ['EPH', 'EFE', 'EF']],
  [50, 'PHP', 'Filipenses', 'NT', ['PHP', 'FIL', 'FLP']],
  [51, 'COL', 'Colosenses', 'NT', ['COL']],
  [52, '1TH', '1 Tesalonicenses', 'NT', ['1TH', '1TS']],
  [53, '2TH', '2 Tesalonicenses', 'NT', ['2TH', '2TS']],
  [54, '1TI', '1 Timoteo', 'NT', ['1TI', '1TM']],
  [55, '2TI', '2 Timoteo', 'NT', ['2TI', '2TM']],
  [56, 'TIT', 'Tito', 'NT', ['TIT']],
  [57, 'PHM', 'Filemón', 'NT', ['PHM', 'FLM']],
  [58, 'HEB', 'Hebreos', 'NT', ['HEB']],
  [59, 'JAS', 'Santiago', 'NT', ['JAS', 'STG']],
  [60, '1PE', '1 Pedro', 'NT', ['1PE', '1P']],
  [61, '2PE', '2 Pedro', 'NT', ['2PE', '2P']],
  [62, '1JN', '1 Juan', 'NT', ['1JN', '1JO']],
  [63, '2JN', '2 Juan', 'NT', ['2JN', '2JO']],
  [64, '3JN', '3 Juan', 'NT', ['3JN', '3JO']],
  [65, 'JUD', 'Judas', 'NT', ['JUD']],
  [66, 'REV', 'Apocalipsis', 'NT', ['REV', 'APO', 'AP']],
];

function normalizeKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^san\s+/, '')
    .replace(/\s+de los apostoles$/, '')
    .replace(/\s+de los cantares$/, '')
    .replace(/[^a-z0-9]/g, '');
}

const ALIAS_TO_BOOK_ID = {};
const NORMALIZED_NAME_TO_ID = {};

for (const [id, , name, , aliases] of CANONICAL_BOOKS) {
  NORMALIZED_NAME_TO_ID[normalizeKey(name)] = id;
  for (const a of aliases) {
    ALIAS_TO_BOOK_ID[a.toUpperCase()] = id;
    NORMALIZED_NAME_TO_ID[normalizeKey(a)] = id;
  }
}

function resolveBookId(rawIdentifier) {
  if (!rawIdentifier || typeof rawIdentifier === 'object') return null;
  const upper = String(rawIdentifier).trim().toUpperCase();
  if (ALIAS_TO_BOOK_ID[upper]) return ALIAS_TO_BOOK_ID[upper];
  const norm = normalizeKey(rawIdentifier);
  return NORMALIZED_NAME_TO_ID[norm] || null;
}

const DEFAULT_NAMES = {
  VBL: 'Versión Biblia Libre',
  RV1909: 'Reina-Valera 1909',
  RVR1960: 'Reina-Valera 1960',
  RVA2015: 'Reina-Valera Actualizada 2015',
  NVI: 'Nueva Versión Internacional',
  DHH: 'Dios Habla Hoy',
  NTV: 'Nueva Traducción Viviente',
  LBLA: 'La Biblia de las Américas',
  NBLA: 'Nueva Biblia de las Américas',
  RVC: 'Reina-Valera Contemporánea',
  TLA: 'Traducción en Lenguaje Actual',
  NRV: 'Nueva Reina Valera',
};

function cleanInlineUsfm(rawText, versionId, bookId, chapter, verse, stmts) {
  let text = String(rawText || '').replace(/\\f\s+.*?\\f\*/g, (match) => {
    const ftMatch = match.match(/\\ft\s+([^\\]+)/);
    const noteText = ftMatch ? ftMatch[1].trim() : match.replace(/\\[a-z0-9*]+/gi, '').trim();
    if (noteText && stmts) stmts.footnote.run(versionId, bookId, chapter, verse, noteText);
    return '';
  });

  text = text.replace(/\\x\s+.*?\\x\*/g, (match) => {
    const xtMatch = match.match(/\\xt\s+([^\\]+)/);
    const refText = xtMatch ? xtMatch[1].trim() : match.replace(/\\[a-z0-9*]+/gi, '').trim();
    if (refText && stmts) stmts.xref.run(versionId, bookId, chapter, verse, refText);
    return '';
  });

  // Eliminar atributos USFM 3.0 (ej: |strong="H7225" o |x-occurrence="1")
  text = text.replace(/\|[a-z0-9_-]+="[^"]*"/gi, '');
  // Eliminar marcadores USFM en línea y anidados (\+w, \w*, \add, \nd, etc.)
  text = text.replace(/\\\+?[a-z0-9]+\*/gi, '');
  text = text.replace(/\\\+?[a-z0-9]+\s*/gi, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

function parseUsfmFile(filePath, versionId, stmts, onVerseSaved, onHeadingFound) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  let bookId = null;
  let chapter = 0;
  let pendingHeadings = [];
  let currentVerse = null;
  let currentVerseText = '';
  let maxChapter = 0;

  const flushVerse = () => {
    if (bookId && chapter > 0 && currentVerse !== null) {
      const cleaned = cleanInlineUsfm(currentVerseText, versionId, bookId, chapter, currentVerse, stmts);
      if (cleaned) {
        stmts.verse.run(versionId, bookId, chapter, currentVerse, cleaned);
        onVerseSaved();
      }
    }
    currentVerse = null;
    currentVerseText = '';
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const idMatch = line.match(/^\\id\s+([1-3]?[A-Z]{2,3})/i);
    if (idMatch) {
      flushVerse();
      bookId = ALIAS_TO_BOOK_ID[idMatch[1].toUpperCase()] || null;
      continue;
    }

    if (!bookId) continue;

    const chapMatch = line.match(/^\\c\s+(\d+)/);
    if (chapMatch) {
      flushVerse();
      chapter = parseInt(chapMatch[1], 10);
      if (chapter > maxChapter) maxChapter = chapter;
      continue;
    }

    const headingMatch = line.match(/^\\(?:m?s[1-3]?)\s+(.+)$/i);
    if (headingMatch) {
      flushVerse();
      const title = cleanInlineUsfm(headingMatch[1], versionId, bookId, chapter, 1, null);
      if (title) pendingHeadings.push(title);
      continue;
    }

    const verseMatch = line.match(/^\\v\s+(\d+)(?:-\d+)?\s*(.*)$/);
    if (verseMatch) {
      flushVerse();
      currentVerse = parseInt(verseMatch[1], 10);
      currentVerseText = verseMatch[2] || '';

      if (pendingHeadings.length > 0 && chapter > 0) {
        for (const h of pendingHeadings) {
          stmts.heading.run(versionId, bookId, chapter, currentVerse, h);
          onHeadingFound(bookId, chapter, currentVerse, h);
        }
        pendingHeadings = [];
      }
      continue;
    }

    if (currentVerse !== null) {
      currentVerseText += ' ' + line;
    }
  }

  flushVerse();
  return { bookId, maxChapter };
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/gi, '&');
}

function parseYouVersionChapterHtml(html, versionId, bookId, chapter, stmts, onVerseSaved, onHeadingFound) {
  const tokenRegex = /(<[^>]+>)|([^<]+)/g;
  const stack = [];
  const versesMap = new Map();
  let pendingHeadings = [];
  let count = 0;

  let match;
  while ((match = tokenRegex.exec(html)) !== null) {
    const tag = match[1];
    const textNode = match[2];

    if (tag) {
      // Ignorar comentarios HTML
      if (tag.startsWith('<!--')) continue;

      const isClosing = /^<\s*\//.test(tag);
      const tagNameMatch = tag.match(/^<\s*\/?\s*([a-z0-9]+)/i);
      if (!tagNameMatch) continue;
      const tagName = tagNameMatch[1].toLowerCase();

      if (isClosing) {
        for (let i = stack.length - 1; i >= 0; i--) {
          if (stack[i].tagName === tagName) {
            const popped = stack.splice(i);
            for (const el of popped) {
              if (el.role === 'heading_block') {
                const hClean = decodeHtmlEntities(el.buffer).replace(/\s+/g, ' ').trim();
                if (hClean) pendingHeadings.push(hClean);
              } else if (el.role === 'note') {
                const fnClean = decodeHtmlEntities(el.buffer).replace(/\s+/g, ' ').trim();
                const parentVerse = [...stack].reverse().find((s) => s.role === 'verse');
                if (fnClean && parentVerse && parentVerse.verseNum > 0) {
                  stmts.footnote.run(versionId, bookId, chapter, parentVerse.verseNum, fnClean);
                }
              }
            }
            break;
          }
        }
        continue;
      }

      const isSelfClosing = /\/>$/.test(tag) || /^(br|hr|img|meta|link|input)$/i.test(tagName);
      if (tagName === 'br') {
        const activeVerse = [...stack].reverse().find((s) => s.role === 'verse');
        if (activeVerse && versesMap.has(activeVerse.verseNum)) {
          versesMap.set(activeVerse.verseNum, versesMap.get(activeVerse.verseNum) + ' ');
        }
      }
      if (isSelfClosing) continue;

      const classMatch = tag.match(/\bclass=["']([^"']*)["']/i);
      const usfmMatch = tag.match(/\bdata-usfm=["']([^"']*)["']/i);
      const classes = classMatch ? classMatch[1].split(/\s+/) : [];
      const usfm = usfmMatch ? usfmMatch[1] : '';

      let role = null;
      let verseNum = 0;

      if (classes.includes('label')) {
        role = 'label';
      } else if (classes.includes('note')) {
        role = 'note';
      } else if (classes.some((c) => /^(m?s[1-4]?|mr|sr|d|sp)$/i.test(c))) {
        role = 'heading_block';
      } else if (classes.includes('verse') || (usfm && usfm.split('.').length >= 3)) {
        role = 'verse';
        if (usfm) {
          const firstRef = usfm.split('+')[0];
          const parts = firstRef.split('.');
          verseNum = parseInt(parts[2], 10) || 0;
        }
        if (!verseNum) {
          const vClass = classes.find((c) => /^v\d+$/i.test(c));
          if (vClass) verseNum = parseInt(vClass.slice(1), 10) || 0;
        }
      }

      stack.push({ tagName, role, verseNum, buffer: '' });
    } else if (textNode) {
      // Ignorar números de capítulo, números de versículo y símbolos de nota (# / *)
      if (stack.some((s) => s.role === 'label')) continue;

      const noteNode = [...stack].reverse().find((s) => s.role === 'note');
      if (noteNode) {
        noteNode.buffer += textNode;
        continue;
      }

      const headingNode = [...stack].reverse().find((s) => s.role === 'heading_block');
      if (headingNode) {
        headingNode.buffer += textNode;
        continue;
      }

      const verseNode = [...stack].reverse().find((s) => s.role === 'verse');
      if (verseNode && verseNode.verseNum > 0) {
        if (pendingHeadings.length > 0) {
          for (const h of pendingHeadings) {
            stmts.heading.run(versionId, bookId, chapter, verseNode.verseNum, h);
            onHeadingFound(bookId, chapter, verseNode.verseNum, h);
          }
          pendingHeadings = [];
        }
        const prev = versesMap.get(verseNode.verseNum) || '';
        versesMap.set(verseNode.verseNum, prev + textNode);
      }
    }
  }

  const sortedVerses = Array.from(versesMap.entries()).sort((a, b) => a[0] - b[0]);
  for (const [vNum, rawVerseText] of sortedVerses) {
    const clean = decodeHtmlEntities(rawVerseText).replace(/\s+/g, ' ').trim();
    if (clean) {
      stmts.verse.run(versionId, bookId, chapter, vNum, clean);
      onVerseSaved();
      count++;
    }
  }

  return count;
}

function parseJsonFile(filePath, versionId, stmts, onVerseSaved, onHeadingFound) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const booksList = Array.isArray(raw) ? raw : raw.books || raw.libros || raw.data || [];
  if (!Array.isArray(booksList)) return;

  for (const bookObj of booksList) {
    if (!bookObj || typeof bookObj !== 'object') continue;

    const bookId =
      resolveBookId(bookObj.usfm) ||
      resolveBookId(bookObj.abbrev) ||
      resolveBookId(bookObj.code) ||
      resolveBookId(bookObj.human) ||
      resolveBookId(bookObj.name);

    // Ignorar libros deuterocanónicos si alguna versión trae más de 66
    if (!bookId) continue;

    const chapters = Array.isArray(bookObj.chapters) ? bookObj.chapters : [];
    let maxChapter = 0;

    chapters.forEach((chapItem, cIdx) => {
      if (!chapItem || typeof chapItem !== 'object') return;

      let chapter = cIdx + 1;
      if (typeof chapItem.usfm === 'string' && chapItem.usfm.includes('.')) {
        chapter = parseInt(chapItem.usfm.split('.').pop(), 10) || chapter;
      } else if (chapItem.number) {
        chapter = parseInt(chapItem.number, 10) || chapter;
      }
      if (chapter > maxChapter) maxChapter = chapter;

      // Formato YouVersion con HTML por capítulo (NTV, NVI, RVA2015, RVR1960, etc.)
      if (typeof chapItem.html === 'string' && chapItem.html.trim().length > 0) {
        parseYouVersionChapterHtml(
          chapItem.html,
          versionId,
          bookId,
          chapter,
          stmts,
          onVerseSaved,
          onHeadingFound
        );
      }
    });

    if (maxChapter > 0) {
      stmts.updateChapters.run(maxChapter, bookId);
    }
  }
}



function build() {
  if (fs.existsSync(LOCAL_DB_PATH)) fs.unlinkSync(LOCAL_DB_PATH);

  const db = new Database(LOCAL_DB_PATH);
  db.exec(`
    CREATE TABLE versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      language TEXT DEFAULT 'es'
    );

    CREATE TABLE books (
      id INTEGER PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      testament TEXT NOT NULL,
      chapters_count INTEGER DEFAULT 0
    );

    CREATE TABLE verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      text TEXT NOT NULL,
      FOREIGN KEY (version_id) REFERENCES versions(id),
      FOREIGN KEY (book_id) REFERENCES books(id)
    );

    CREATE TABLE headings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_id INTEGER,
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      title TEXT NOT NULL
    );

    CREATE TABLE footnotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      text TEXT NOT NULL
    );

    CREATE TABLE cross_refs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      ref_text TEXT NOT NULL
    );

    CREATE INDEX idx_verses_lookup ON verses (version_id, book_id, chapter);
    CREATE INDEX idx_headings_lookup ON headings (version_id, book_id, chapter);
    CREATE INDEX idx_footnotes_lookup ON footnotes (version_id, book_id, chapter);
    CREATE INDEX idx_xrefs_lookup ON cross_refs (version_id, book_id, chapter);
  `);

  const insertBook = db.prepare(
    'INSERT INTO books (id, code, name, testament, chapters_count) VALUES (?, ?, ?, ?, 0)'
  );
  for (const [id, code, name, testament] of CANONICAL_BOOKS) {
    insertBook.run(id, code, name, testament);
  }

  const stmts = {
    version: db.prepare('INSERT INTO versions (code, name, language) VALUES (?, ?, ?)'),
    verse: db.prepare('INSERT INTO verses (version_id, book_id, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'),
    heading: db.prepare('INSERT INTO headings (version_id, book_id, chapter, verse, title) VALUES (?, ?, ?, ?, ?)'),
    footnote: db.prepare('INSERT INTO footnotes (version_id, book_id, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'),
    xref: db.prepare('INSERT INTO cross_refs (version_id, book_id, chapter, verse, ref_text) VALUES (?, ?, ?, ?, ?)'),
    updateChapters: db.prepare(
      'UPDATE books SET chapters_count = MAX(chapters_count, ?) WHERE id = ?'
    ),
  };

  let universalMap = {};
  if (fs.existsSync(UNIVERSAL_HEADINGS_PATH)) {
    universalMap = JSON.parse(fs.readFileSync(UNIVERSAL_HEADINGS_PATH, 'utf8'));
  }

  const folders = fs
    .readdirSync(DATA_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const folderPath = path.join(DATA_DIR, d.name);
      const metaPath = path.join(folderPath, 'meta.json');
      const meta = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf8'))
        : {};
      return {
        folderName: d.name,
        folderPath,
        code: (meta.code || d.name).toUpperCase(),
        name: meta.name || DEFAULT_NAMES[d.name.toUpperCase()] || d.name,
        order: typeof meta.order === 'number' ? meta.order : 99,
      };
    })
    .sort((a, b) => a.order - b.order);

  const runTx = db.transaction(() => {
    for (const ver of folders) {
      const files = fs.readdirSync(ver.folderPath);
      const usfmFiles = files.filter((f) => /\.(usfm|sfm)$/i.test(f));
      const jsonFiles = files.filter(
        (f) => /\.json$/i.test(f) && f.toLowerCase() !== 'meta.json'
      );

      if (usfmFiles.length === 0 && jsonFiles.length === 0) {
        console.log(`⚠️  Carpeta "${ver.folderName}" vacía, saltando...`);
        continue;
      }

      const info = stmts.version.run(ver.code, ver.name, 'es');
      const versionId = info.lastInsertRowid;
      let versesCount = 0;
      let headingsCount = 0;

      const countVerse = () => {
        versesCount++;
      };

      const collectHeading = (bookId, chapter, verse, title) => {
        headingsCount++;
        const key = `${bookId}:${chapter}:${verse}`;
        if (!universalMap[key]) {
          universalMap[key] = title;
        }
      };

      for (const f of usfmFiles) {
        const res = parseUsfmFile(
          path.join(ver.folderPath, f),
          versionId,
          stmts,
          countVerse,
          collectHeading
        );
        if (res.bookId && res.maxChapter > 0) {
          stmts.updateChapters.run(res.maxChapter, res.bookId);
        }
      }

      for (const f of jsonFiles) {
        parseJsonFile(
          path.join(ver.folderPath, f),
          versionId,
          stmts,
          countVerse,
          collectHeading
        );
      }

      console.log(
        `✅ ${ver.code} (${ver.name}): ${versesCount} versículos, ${headingsCount} títulos propios.`
      );
    }

    fs.writeFileSync(
      UNIVERSAL_HEADINGS_PATH,
      JSON.stringify(universalMap, null, 2),
      'utf8'
    );

    const universalEntries = Object.entries(universalMap);
    for (const [coord, title] of universalEntries) {
      const [b, c, v] = coord.split(':').map(Number);
      stmts.heading.run(null, b, c, v, title);
    }
    console.log(`📌 ${universalEntries.length} títulos universales cargados.`);
  });

  runTx();
  db.close();

  if (fs.existsSync(path.dirname(APP_DB_PATH))) {
    fs.copyFileSync(LOCAL_DB_PATH, APP_DB_PATH);
    const buildVersion = Date.now().toString();
    fs.writeFileSync(
      APP_META_PATH,
      `// ARCHIVO GENERADO AUTOMÁTICAMENTE POR Bible-Builder/build-db.js\nexport const BIBLIA_DB_VERSION = '${buildVersion}';\n`,
      'utf8'
    );
    console.log(`🚀 Copiado a BibliaApp/assets/biblia.db (versión ${buildVersion}).`);
  }
}

build();
