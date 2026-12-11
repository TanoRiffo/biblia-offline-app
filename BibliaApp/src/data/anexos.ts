import { ImageSourcePropType } from 'react-native';

export interface LinkedVerse {
  bookId: number;
  bookName: string;
  chapter: number;
  verse: number;
}

export interface AnexoItem {
  id: string;
  title: string;
  category: 'Mapa Histórico' | 'Ilustración';
  period: string;
  summary: string;
  details: string;
  image: ImageSourcePropType;
  linkedVerses: LinkedVerse[];
}

export const BIBLICAL_ANEXOS: AnexoItem[] = [
  {
    id: 'mundo-patriarcas',
    title: 'El Mundo de los Patriarcas y Mesopotamia',
    category: 'Mapa Histórico',
    period: 'Antiguo Testamento • ~2000 a.C.',
    summary: 'Recorrido de Abraham desde Ur de los Caldeos hasta Canaán.',
    details:
      'Muestra la Media Luna Fértil entre los ríos Tigris y Éufrates, pasando por Harán hasta llegar a la tierra prometida de Canaán, incluyendo Siquem, Betel y Hebrón.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Fertile_Crescent_map.svg/1280px-Fertile_Crescent_map.svg.png',
    },
    linkedVerses: [
      { bookId: 1, bookName: 'Génesis', chapter: 2, verse: 10 },
      { bookId: 1, bookName: 'Génesis', chapter: 11, verse: 31 },
      { bookId: 1, bookName: 'Génesis', chapter: 12, verse: 1 },
      { bookId: 1, bookName: 'Génesis', chapter: 12, verse: 5 },
    ],
  },
  {
    id: 'ruta-exodo',
    title: 'La Ruta del Éxodo y el Sinaí',
    category: 'Mapa Histórico',
    period: 'Antiguo Testamento • ~1446 a.C.',
    summary: 'Salida de Egipto, cruce del Mar Rojo y travesía por el desierto.',
    details:
      'Ubica la región de Gosén en el delta del Nilo, el cruce hacia la península del Sinaí, el Monte Sinaí (Horeb) donde se entregó la Ley, y el recorrido hacia Cades-barnea.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Map_of_the_Exodus.jpg/1280px-Map_of_the_Exodus.jpg',
    },
    linkedVerses: [
      { bookId: 2, bookName: 'Éxodo', chapter: 12, verse: 37 },
      { bookId: 2, bookName: 'Éxodo', chapter: 14, verse: 21 },
      { bookId: 2, bookName: 'Éxodo', chapter: 19, verse: 1 },
      { bookId: 4, bookName: 'Números', chapter: 33, verse: 1 },
    ],
  },
  {
    id: 'tabernaculo',
    title: 'Estructura del Tabernáculo en el Desierto',
    category: 'Ilustración',
    period: 'Antiguo Testamento • Éxodo',
    summary: 'Distribución del Atrio, el Lugar Santo y el Lugar Santísimo.',
    details:
      'Esquema del santuario portátil: en el atrio se ubicaban el altar del holocausto y la fuente de bronce; en el Lugar Santo, el candelabro, la mesa de los panes y el altar del incienso; detrás del velo, el Arca del Pacto.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Tabernacle_plan.png/1024px-Tabernacle_plan.png',
    },
    linkedVerses: [
      { bookId: 2, bookName: 'Éxodo', chapter: 25, verse: 8 },
      { bookId: 2, bookName: 'Éxodo', chapter: 26, verse: 33 },
      { bookId: 58, bookName: 'Hebreos', chapter: 9, verse: 2 },
    ],
  },
  {
    id: 'doce-tribus',
    title: 'Reparto de las Doce Tribus de Israel',
    category: 'Mapa Histórico',
    period: 'Antiguo Testamento • ~1400 a.C.',
    summary: 'División territorial de Canaán tras la conquista bajo Josué.',
    details:
      'Muestra las porciones asignadas a cada tribu a ambos lados del río Jordán, desde Dan en el norte hasta Beerseba en el sur, incluyendo las ciudades de refugio.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/12_Tribes_of_Israel_Map.svg/800px-12_Tribes_of_Israel_Map.svg.png',
    },
    linkedVerses: [
      { bookId: 6, bookName: 'Josué', chapter: 13, verse: 7 },
      { bookId: 6, bookName: 'Josué', chapter: 14, verse: 1 },
      { bookId: 6, bookName: 'Josué', chapter: 20, verse: 7 },
    ],
  },
  {
    id: 'jerusalen-jesus',
    title: 'Jerusalén en Tiempos de Jesús',
    category: 'Mapa Histórico',
    period: 'Nuevo Testamento • Siglo I d.C.',
    summary: 'El Templo de Herodes, el Getsemaní, el Pretorio y el Gólgota.',
    details:
      'Plano de la ciudad amurallada en el siglo I: destaca la explanada del Templo, la Fortaleza Antonia, el estanque de Betesda, el Monte de los Olivos al este y el Calvario fuera del muro.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Jerusalem_in_the_time_of_Jesus.jpg/1024px-Jerusalem_in_the_time_of_Jesus.jpg',
    },
    linkedVerses: [
      { bookId: 40, bookName: 'Mateo', chapter: 21, verse: 10 },
      { bookId: 42, bookName: 'Lucas', chapter: 19, verse: 41 },
      { bookId: 43, bookName: 'Juan', chapter: 5, verse: 2 },
      { bookId: 43, bookName: 'Juan', chapter: 19, verse: 17 },
    ],
  },
  {
    id: 'viajes-pablo',
    title: 'Los Viajes Misioneros del Apóstol Pablo',
    category: 'Mapa Histórico',
    period: 'Nuevo Testamento • ~46–62 d.C.',
    summary: 'Expansión del evangelio por Asia Menor, Grecia y Roma.',
    details:
      'Traza las rutas marítimas y terrestres desde Antioquía de Siria hacia Chipre, Galacia, Éfeso, Filipos, Tesalónica, Atenas, Corinto y finalmente su viaje hacia Roma.',
    image: {
      uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Journeys_of_St_Paul.svg/1280px-Journeys_of_St_Paul.svg.png',
    },
    linkedVerses: [
      { bookId: 44, bookName: 'Hechos', chapter: 13, verse: 2 },
      { bookId: 44, bookName: 'Hechos', chapter: 16, verse: 9 },
      { bookId: 44, bookName: 'Hechos', chapter: 17, verse: 16 },
      { bookId: 44, bookName: 'Hechos', chapter: 28, verse: 14 },
    ],
  },
];

export function getAnexosForVerse(
  bookId: number,
  chapter: number,
  verse: number
): AnexoItem[] {
  return BIBLICAL_ANEXOS.filter((anexo) =>
    anexo.linkedVerses.some(
      (v) => v.bookId === bookId && v.chapter === chapter && v.verse === verse
    )
  );
}