import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useSettings } from '../context/SettingsContext';
import { useReader } from '../context/ReaderContext';
import { getVersesByRefs, SearchResult } from '../db/biblieDb';
import {
  getAllFavorites,
  getAllNotes,
  toggleFavoriteVerse,
  getCollections,
  createCollection,
  deleteCollection,
  getCollectionItems,
  removeVerseFromCollection,
  StudyCollection,
  CollectionItemRecord,
} from '../db/userDb';

type SavedTab = 'favorites' | 'collections';

interface EnrichedSavedVerse extends SearchResult {
  isFav: boolean;
  note?: string;
}

interface EnrichedCollectionItem extends CollectionItemRecord {
  book_name: string;
  text: string;
}

export default function SavedScreen() {
  const { colors, fontSize } = useSettings();
  const { selectedVersion, goToPassage } = useReader();
  const navigation = useNavigation<any>();

  const [tab, setTab] = useState<SavedTab>('favorites');

  // Estado Favoritos y Notas
  const [savedVerses, setSavedVerses] = useState<EnrichedSavedVerse[]>([]);

  // Estado Colecciones
  const [collections, setCollections] = useState<StudyCollection[]>([]);
  const [activeCollection, setActiveCollection] =
    useState<StudyCollection | null>(null);
  const [collectionItems, setCollectionItems] = useState<
    EnrichedCollectionItem[]
  >([]);

  // Modal nueva colección
  const [newModalVisible, setNewModalVisible] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');

  const loadAllSavedData = useCallback(async () => {
    if (!selectedVersion) return;

    const [favs, notes, cols] = await Promise.all([
      getAllFavorites(),
      getAllNotes(),
      getCollections(),
    ]);
    setCollections(cols);

    // Combinar coordenadas únicas de favoritos y notas
    const coordMap = new Map<
      string,
      { bookId: number; chapter: number; verse: number; isFav: boolean; note?: string }
    >();

    for (const f of favs) {
      const key = `${f.book_id}-${f.chapter}-${f.verse}`;
      coordMap.set(key, {
        bookId: f.book_id,
        chapter: f.chapter,
        verse: f.verse,
        isFav: true,
      });
    }

    for (const n of notes) {
      const key = `${n.book_id}-${n.chapter}-${n.verse}`;
      const existing = coordMap.get(key);
      if (existing) {
        existing.note = n.note_text;
      } else {
        coordMap.set(key, {
          bookId: n.book_id,
          chapter: n.chapter,
          verse: n.verse,
          isFav: false,
          note: n.note_text,
        });
      }
    }

    const refs = Array.from(coordMap.values());
    const texts = await getVersesByRefs(selectedVersion.id, refs);

    const enriched: EnrichedSavedVerse[] = texts.map((t) => {
      const meta = coordMap.get(`${t.book_id}-${t.chapter}-${t.verse}`);
      return {
        ...t,
        isFav: meta?.isFav ?? false,
        note: meta?.note,
      };
    });

    setSavedVerses(enriched);
  }, [selectedVersion]);

  useFocusEffect(
    useCallback(() => {
      loadAllSavedData();
    }, [loadAllSavedData])
  );

  const openCollection = async (col: StudyCollection) => {
    setActiveCollection(col);
    if (!selectedVersion) return;

    const rawItems = await getCollectionItems(col.id);
    const texts = await getVersesByRefs(
      selectedVersion.id,
      rawItems.map((i) => ({
        bookId: i.book_id,
        chapter: i.chapter,
        verse: i.verse,
      }))
    );

    const textMap = new Map<string, SearchResult>();
    for (const t of texts) {
      textMap.set(`${t.book_id}-${t.chapter}-${t.verse}`, t);
    }

    const merged: EnrichedCollectionItem[] = rawItems.map((item) => {
      const found = textMap.get(`${item.book_id}-${item.chapter}-${item.verse}`);
      return {
        ...item,
        book_name: found?.book_name ?? `Libro ${item.book_id}`,
        text: found?.text ?? '',
      };
    });

    setCollectionItems(merged);
  };

  const handleCreateCollection = async () => {
    if (!titleInput.trim()) return;
    await createCollection(titleInput, descInput);
    setTitleInput('');
    setDescInput('');
    setNewModalVisible(false);
    loadAllSavedData();
  };

  const confirmDeleteCollection = (col: StudyCollection) => {
    Alert.alert(
      'Eliminar colección',
      `¿Seguro que querés borrar "${col.title}" y sus apuntes guardados?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteCollection(col.id);
            if (activeCollection?.id === col.id) setActiveCollection(null);
            loadAllSavedData();
          },
        },
      ]
    );
  };

  const jumpToVerse = (bookId: number, chapter: number) => {
    goToPassage(bookId, chapter);
    navigation.navigate('Biblia');
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* HEADER */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>Guardados</Text>
        {tab === 'collections' && !activeCollection && (
          <TouchableOpacity
            style={[styles.newBtn, { backgroundColor: colors.primaryLight }]}
            onPress={() => setNewModalVisible(true)}
          >
            <Ionicons name="add" size={18} color={colors.primary} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
              Nueva carpeta
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* SELECTOR DE SUB-PESTAÑA */}
      <View style={styles.segmentWrapper}>
        <View
          style={[
            styles.segmentRow,
            { backgroundColor: colors.sidebar, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              tab === 'favorites' && { backgroundColor: colors.primary },
            ]}
            onPress={() => {
              setTab('favorites');
              setActiveCollection(null);
            }}
          >
            <Text
              style={[
                styles.segmentText,
                { color: tab === 'favorites' ? colors.onPrimary : colors.textSecondary },
              ]}
            >
              Favoritos y Notas ({savedVerses.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              tab === 'collections' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setTab('collections')}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color: tab === 'collections' ? colors.onPrimary : colors.textSecondary,
                },
              ]}
            >
              Colecciones ({collections.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* VISTA 1: FAVORITOS Y NOTAS */}
      {tab === 'favorites' ? (
        savedVerses.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="bookmark-outline"
              size={42}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Todavía no tenés versículos guardados. Tocá cualquier versículo mientras leés la Biblia para marcarlo como favorito o agregarle una nota.
            </Text>
          </View>
        ) : (
          <FlatList
            data={savedVerses}
            keyExtractor={(item) => `${item.book_id}-${item.chapter}-${item.verse}`}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.cardHeader}>
                  <TouchableOpacity
                    onPress={() => jumpToVerse(item.book_id, item.chapter)}
                  >
                    <Text style={[styles.refText, { color: colors.primary }]}>
                      {item.book_name} {item.chapter}:{item.verse}
                    </Text>
                  </TouchableOpacity>

                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {item.isFav && (
                      <TouchableOpacity
                        onPress={async () => {
                          await toggleFavoriteVerse(
                            item.book_id,
                            item.chapter,
                            item.verse
                          );
                          loadAllSavedData();
                        }}
                      >
                        <Ionicons name="heart" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => jumpToVerse(item.book_id, item.chapter)}
                    >
                      <Ionicons
                        name="open-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text
                  style={{
                    fontSize: Math.max(15, fontSize - 1),
                    lineHeight: 23,
                    color: colors.text,
                  }}
                >
                  {item.text}
                </Text>

                {item.note ? (
                  <View
                    style={[
                      styles.noteBox,
                      {
                        backgroundColor: colors.sidebar,
                        borderLeftColor: colors.primary,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, color: colors.text }}>
                      📝 {item.note}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          />
        )
      ) : /* VISTA 2: COLECCIONES (CARPETAS) */
      !activeCollection ? (
        collections.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="folder-open-outline"
              size={42}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Creá carpetas para armar predicaciones o estudios temáticos guardando versículos de distintos libros con sus propias notas.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={() => setNewModalVisible(true)}
            >
              <Text style={styles.primaryBtnText}>Crear primera carpeta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={collections}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.folderCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => openCollection(item)}
              >
                <View
                  style={[
                    styles.folderIcon,
                    { backgroundColor: colors.primaryLight },
                  ]}
                >
                  <Ionicons name="folder" size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.folderTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                  {item.description ? (
                    <Text
                      numberOfLines={2}
                      style={{ fontSize: 13, color: colors.textSecondary }}
                    >
                      {item.description}
                    </Text>
                  ) : null}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: colors.primary,
                      marginTop: 2,
                    }}
                  >
                    {item.items_count}{' '}
                    {item.items_count === 1 ? 'versículo' : 'versículos'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => confirmDeleteCollection(item)}
                  style={{ padding: 6 }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          />
        )
      ) : (
        /* DETALLE DE UNA COLECCIÓN */
        <View style={{ flex: 1 }}>
          <View style={styles.detailHeader}>
            <TouchableOpacity
              style={styles.backRow}
              onPress={() => {
                setActiveCollection(null);
                loadAllSavedData();
              }}
            >
              <Ionicons name="arrow-back" size={18} color={colors.primary} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                Todas las colecciones
              </Text>
            </TouchableOpacity>
            <Text style={[styles.detailTitle, { color: colors.text }]}>
              {activeCollection.title}
            </Text>
            {activeCollection.description ? (
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                {activeCollection.description}
              </Text>
            ) : null}
          </View>

          {collectionItems.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Esta carpeta todavía está vacía. Abrí la Biblia, tocá un versículo y guardalo aquí con su nota.
              </Text>
            </View>
          ) : (
            <FlatList
              data={collectionItems}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <TouchableOpacity
                      onPress={() => jumpToVerse(item.book_id, item.chapter)}
                    >
                      <Text style={[styles.refText, { color: colors.primary }]}>
                        {item.book_name} {item.chapter}:{item.verse}
                      </Text>
                    </TouchableOpacity>

                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <TouchableOpacity
                        onPress={() => jumpToVerse(item.book_id, item.chapter)}
                      >
                        <Ionicons
                          name="open-outline"
                          size={18}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={async () => {
                          await removeVerseFromCollection(item.id);
                          openCollection(activeCollection);
                        }}
                      >
                        <Ionicons
                          name="close-circle-outline"
                          size={18}
                          color={colors.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text
                    style={{
                      fontSize: Math.max(15, fontSize - 1),
                      lineHeight: 23,
                      color: colors.text,
                    }}
                  >
                    {item.text}
                  </Text>

                  {item.item_note ? (
                    <View
                      style={[
                        styles.noteBox,
                        {
                          backgroundColor: colors.sidebar,
                          borderLeftColor: colors.primary,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 13, color: colors.text }}>
                        📌 {item.item_note}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
            />
          )}
        </View>
      )}

      {/* MODAL CREAR NUEVA COLECCIÓN */}
      <Modal
        visible={newModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Nueva Colección
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Título (ej: Sermón: La Esperanza)"
              placeholderTextColor={colors.textSecondary}
              value={titleInput}
              onChangeText={setTitleInput}
            />
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  height: 76,
                  textAlignVertical: 'top',
                  paddingTop: 10,
                },
              ]}
              placeholder="Descripción o bosquejo general..."
              placeholderTextColor={colors.textSecondary}
              multiline
              value={descInput}
              onChangeText={setDescInput}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { backgroundColor: colors.sidebar, flex: 1 },
                ]}
                onPress={() => setNewModalVisible(false)}
              >
                <Text style={{ fontWeight: '600', color: colors.text }}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { backgroundColor: colors.primary, flex: 1 },
                ]}
                onPress={handleCreateCollection}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>
                  Crear
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  segmentWrapper: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  segmentRow: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13, fontWeight: '600' },
  listContent: { padding: 16, paddingTop: 8, gap: 12, paddingBottom: 32 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refText: { fontSize: 15, fontWeight: '700' },
  noteBox: {
    padding: 10,
    borderLeftWidth: 3,
    borderRadius: 6,
  },
  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  folderIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  folderTitle: { fontSize: 16, fontWeight: '700' },
  detailHeader: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6, gap: 2 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  detailTitle: { fontSize: 20, fontWeight: '800' },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 21 },
  primaryBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  modalBtn: {
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
});