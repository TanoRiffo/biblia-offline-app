const fs = require('fs');
const path = require('path');

const ANEXOS_DIR = path.join(__dirname, 'anexos');
const RAW_DIR = path.join(ANEXOS_DIR, 'raw-images');
const RESOLVED_PATH = path.join(ANEXOS_DIR, 'resolved-sources.json');

if (!fs.existsSync(RAW_DIR)) fs.mkdirSync(RAW_DIR, { recursive: true });

const HEADERS = {
  'User-Agent': 'BibliaAppOfflineBuilder/1.0 (https://github.com/TanoRiffo)',
};

// Filtro para evitar iconografía religiosa tradicional y priorizar mapas/diagramas históricos
const BLOCKED_TERMS = /(saint|virgin|madonna|altarpiece|cathedral|pope|basilica|fresco|rosary|reliquary|abbey|monastery)/i;

const SEARCH_ITEMS = [
  { filename: 'daniel-2-estatua.jpg', query: 'Nebuchadnezzar statue kingdoms Daniel diagram' },
  { filename: 'daniel-7-bestias.jpg', query: 'Four beasts Daniel 7 kingdoms chart' },
  { filename: 'daniel-8-9-santuario.png', query: '2300 days 70 weeks Daniel prophecy chart' },
  { filename: 'apocalipsis-7-iglesias.png', query: 'Seven churches of Asia map Revelation' },
  { filename: 'apocalipsis-panorama.jpg', query: 'Revelation seven seals trumpets chart diagram' },
  { filename: 'recorrido-ministerio-jesus.jpg', query: 'Ministry of Jesus Palestine map Galilee Judea' },
  { filename: 'mar-galilea-sembrador.png', query: 'Sea of Galilee map Capernaum Bethsaida' },
  { filename: 'parabola-buen-samaritano.jpg', query: 'Jerusalem to Jericho road map topography' },
  { filename: 'jerusalen-jesus.jpg', query: 'Jerusalem time of Jesus map plan' },
  { filename: 'mundo-patriarcas.png', query: 'Fertile Crescent map Abraham Ur Haran' },
  { filename: 'ruta-exodo.jpg', query: 'Exodus Sinai map Moses route' },
  { filename: 'tabernaculo-plano.png', query: 'Tabernacle plan court holy place' },
  { filename: 'templo-salomon.png', query: 'Solomon Temple plan diagram Jerusalem' },
  { filename: 'doce-tribus.png', query: 'Twelve Tribes of Israel map Canaan' },
  { filename: 'reino-dividido.png', query: 'Kingdoms of Israel and Judah map divided' },
  { filename: 'exilio-regreso-esdras.png', query: 'Babylonian captivity return Jerusalem map' },
  { filename: 'viajes-pablo.png', query: 'Journeys of Paul map missionary' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function findImageResource(query) {
  const apiUrl =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search' +
    `&gsrsearch=${encodeURIComponent(query)}` +
    '&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=1200&format=json';

  const res = await fetch(apiUrl, { headers: HEADERS });
  if (!res.ok) return null;

  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  for (const page of pages) {
    const title = page.title || '';
    if (BLOCKED_TERMS.test(title)) continue;

    const info = page.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    const sourcePage = info?.descriptionurl;

    if (url && sourcePage && /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(url)) {
      return {
        url,
        sourceName: `Wikimedia Commons — ${title.replace(/^File:/i, '')}`,
        sourceUrl: sourcePage,
      };
    }
  }
  return null;
}

async function downloadAll() {
  let resolved = {};
  if (fs.existsSync(RESOLVED_PATH)) {
    resolved = JSON.parse(fs.readFileSync(RESOLVED_PATH, 'utf8'));
  }

  for (const item of SEARCH_ITEMS) {
    const dest = path.join(RAW_DIR, item.filename);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 5000 && resolved[item.filename]) {
      console.log(`⏭️  Ya existe: ${item.filename}`);
      continue;
    }

    try {
      const resource = await findImageResource(item.query);
      if (!resource) {
        console.log(`⚠️  Sin resultados adecuados para: ${item.filename}`);
        continue;
      }

      const res = await fetch(resource.url, { headers: HEADERS });
      if (!res.ok) {
        console.log(`⚠️  Error HTTP ${res.status} bajando ${item.filename}`);
        continue;
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buffer);
      resolved[item.filename] = {
        sourceName: resource.sourceName,
        sourceUrl: resource.sourceUrl,
      };

      console.log(`✅ Descargado: ${item.filename} (${Math.round(buffer.length / 1024)} KB)`);
      await sleep(500);
    } catch (err) {
      console.log(`❌ Error con ${item.filename}:`, err.message);
    }
  }

  fs.writeFileSync(RESOLVED_PATH, JSON.stringify(resolved, null, 2), 'utf8');
  console.log('\n📄 Fuentes guardadas en anexos/resolved-sources.json');
}

downloadAll();