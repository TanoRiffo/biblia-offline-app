import { Ionicons } from '@expo/vector-icons';
import { VerseRef } from '../db/biblieDb';

export interface BibleTopic {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  refs: VerseRef[];
}

export const BIBLE_TOPICS: BibleTopic[] = [
  {
    id: 'amor',
    title: 'El Amor de Dios y al Prójimo',
    description: 'La esencia del carácter de Dios y cómo amar a los demás.',
    icon: 'heart-outline',
    refs: [
      { bookId: 43, chapter: 3, verse: 16 },  // Juan 3:16
      { bookId: 46, chapter: 13, verse: 4 },  // 1 Corintios 13:4
      { bookId: 46, chapter: 13, verse: 5 },  // 1 Corintios 13:5
      { bookId: 46, chapter: 13, verse: 6 },  // 1 Corintios 13:6
      { bookId: 46, chapter: 13, verse: 7 },  // 1 Corintios 13:7
      { bookId: 62, chapter: 4, verse: 7 },   // 1 Juan 4:7
      { bookId: 62, chapter: 4, verse: 8 },   // 1 Juan 4:8
      { bookId: 45, chapter: 8, verse: 38 },  // Romanos 8:38
      { bookId: 45, chapter: 8, verse: 39 },  // Romanos 8:39
    ],
  },
  {
    id: 'caida-lucifer',
    title: 'La Caída de Lucifer',
    description: 'El origen del mal, la rebelión en el cielo y su destino.',
    icon: 'flame-outline',
    refs: [
      { bookId: 23, chapter: 14, verse: 12 }, // Isaías 14:12
      { bookId: 23, chapter: 14, verse: 13 }, // Isaías 14:13
      { bookId: 23, chapter: 14, verse: 14 }, // Isaías 14:14
      { bookId: 26, chapter: 28, verse: 14 }, // Ezequiel 28:14
      { bookId: 26, chapter: 28, verse: 15 }, // Ezequiel 28:15
      { bookId: 26, chapter: 28, verse: 17 }, // Ezequiel 28:17
      { bookId: 42, chapter: 10, verse: 18 }, // Lucas 10:18
      { bookId: 66, chapter: 12, verse: 7 },  // Apocalipsis 12:7
      { bookId: 66, chapter: 12, verse: 8 },  // Apocalipsis 12:8
      { bookId: 66, chapter: 12, verse: 9 },  // Apocalipsis 12:9
    ],
  },
  {
    id: 'paz-ansiedad',
    title: 'Paz frente a la Ansiedad',
    description: 'Promesas de descanso y confianza en medio de las pruebas.',
    icon: 'leaf-outline',
    refs: [
      { bookId: 50, chapter: 4, verse: 6 },   // Filipenses 4:6
      { bookId: 50, chapter: 4, verse: 7 },   // Filipenses 4:7
      { bookId: 40, chapter: 11, verse: 28 }, // Mateo 11:28
      { bookId: 40, chapter: 11, verse: 29 }, // Mateo 11:29
      { bookId: 60, chapter: 5, verse: 7 },   // 1 Pedro 5:7
      { bookId: 19, chapter: 46, verse: 1 },  // Salmos 46:1
      { bookId: 43, chapter: 14, verse: 27 }, // Juan 14:27
    ],
  },
  {
    id: 'fe-esperanza',
    title: 'Fe y Esperanza',
    description: 'Confiar en las promesas de Dios incluso sin verlas.',
    icon: 'compass-outline',
    refs: [
      { bookId: 58, chapter: 11, verse: 1 },  // Hebreos 11:1
      { bookId: 58, chapter: 11, verse: 6 },  // Hebreos 11:6
      { bookId: 45, chapter: 10, verse: 17 }, // Romanos 10:17
      { bookId: 19, chapter: 23, verse: 1 },  // Salmos 23:1
      { bookId: 19, chapter: 23, verse: 4 },  // Salmos 23:4
      { bookId: 24, chapter: 29, verse: 11 }, // Jeremías 29:11
    ],
  },
  {
    id: 'perdon-gracia',
    title: 'Perdón y Gracia',
    description: 'La salvación por gracia y el perdón restaurador.',
    icon: 'sparkles-outline',
    refs: [
      { bookId: 62, chapter: 1, verse: 9 },   // 1 Juan 1:9
      { bookId: 49, chapter: 2, verse: 8 },   // Efesios 2:8
      { bookId: 49, chapter: 2, verse: 9 },   // Efesios 2:9
      { bookId: 19, chapter: 103, verse: 12 },// Salmos 103:12
      { bookId: 45, chapter: 5, verse: 8 },   // Romanos 5:8
      { bookId: 40, chapter: 6, verse: 14 },  // Mateo 6:14
    ],
  },
  {
    id: 'sabiduria',
    title: 'Sabiduría y Dirección',
    description: 'Guía práctica para tomar decisiones conforme a la Palabra.',
    icon: 'bulb-outline',
    refs: [
      { bookId: 20, chapter: 3, verse: 5 },   // Proverbios 3:5
      { bookId: 20, chapter: 3, verse: 6 },   // Proverbios 3:6
      { bookId: 59, chapter: 1, verse: 5 },   // Santiago 1:5
      { bookId: 19, chapter: 119, verse: 105 },// Salmos 119:105
      { bookId: 20, chapter: 16, verse: 3 },  // Proverbios 16:3
    ],
  },
];