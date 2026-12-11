import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
//import { getAnexosForChapter } from '../db/anexoDb';

import { getChapterContent, Verse } from '../db/biblieDb';
import {
  logReadingMinutes,
  logChapterRead,
  getChapterFavorites,
  getChapterNotes,
} from '../db/userDb';
import { useReader } from '../context/ReaderContext';
import { useSettings } from '../context/SettingsContext';
import { AnexoRecord } from '../db/anexoDb';
import AnexoOverlay from '../components/anexoOverlay';
import VerseStudyModal, { ActiveStudyVerse } from '../components/verseStudyModal';

export default function ReaderScreen() {
  const {
    loading,
    versions,
    books,
    selectedVersion,
    selectedBook,
    selectedChapter,
    setSelectedVersion,
    setSelectedBook,
    setSelectedChapter,
  } = useReader();

  const { colors, fontSize, favoriteColor, isDark } = useSettings();

  const [verses, setVerses] = useState<Verse[]>([]);
  const [chapterAnexos, setChapterAnexos] = useState<Record<number, AnexoRecord[]>>({});
  const [activeAnexo, setActiveAnexo] = useState<AnexoRecord | null>(null);

  const [favoriteVerses, setFavoriteVerses] = useState<number[]>([]);
  const [verseNotes, setVerseNotes] = useState<Record<number, string>>({});
  const [studyTarget, setStudyTarget] = useState<ActiveStudyVerse | null>(null);

  const [bookModalVisible, setBookModalVisible] = useState(false);
  const [versionModalVisible, setVersionModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'AT' | 'NT'>('AT');
  const [expandedVerseId, setExpandedVerseId] = useState<number | null>(null);

  const versesListRef = useRef<FlatList>(null);

  const refreshUserAnnotations = useCallback(async () => {
    if (!selectedBook) return;
    const [favs, notes] = await Promise.all([
      getChapterFavorites(selectedBook.id, selectedChapter),
      getChapterNotes(selectedBook.id, selectedChapter),
    ]);
    setFavoriteVerses(favs);
    setVerseNotes(notes);
  }, [selectedBook, selectedChapter]);

  useEffect(() => {
  if (!selectedVersion || !selectedBook) return;
  async function loadChapter() {
    const content = await getChapterContent(
      selectedVersion!.id,
      selectedBook!.id,
      selectedChapter
    );
    setVerses(content);
    setExpandedVerseId(null);
    versesListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }
  loadChapter();
}, [selectedVersion, selectedBook, selectedChapter]);

useEffect(() => {
  if (!selectedBook) return;
  //getAnexosForChapter(selectedBook.id, selectedChapter).then(setChapterAnexos);
  refreshUserAnnotations();
}, [selectedBook, selectedChapter, refreshUserAnnotations]);


  useFocusEffect(
    useCallback(() => {
      refreshUserAnnotations();
      const interval = setInterval(() => {
        logReadingMinutes(1);
      }, 60000);
      return () => clearInterval(interval);
    }, [refreshUserAnnotations])
  );

  useEffect(() => {
    if (!selectedBook) return;
    logChapterRead();
  }, [selectedBook?.id, selectedChapter]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.textSecondary }}>
          Preparando Biblia...
        </Text>
      </View>
    );
  }

  const chaptersArray = selectedBook
    ? Array.from({ length: selectedBook.chapters_count }, (_, i) => i + 1)
    : [];

  const filteredBooks = books.filter((b) => b.testament === activeTab);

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
        <TouchableOpacity
          style={styles.bookSelectorBtn}
          onPress={() => {
            if (selectedBook) setActiveTab(selectedBook.testament);
            setBookModalVisible(true);
          }}
        >
          <Text style={[styles.bookSelectorText, { color: colors.text }]}>
            {selectedBook?.name} {selectedChapter} ▾
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.versionPill,
            {
              backgroundColor: colors.primaryLight,
              borderColor: colors.primary,
            },
          ]}
          onPress={() => setVersionModalVisible(true)}
        >
          <Text style={[styles.versionPillText, { color: colors.primary }]}>
            {selectedVersion?.code} ▾
          </Text>
        </TouchableOpacity>
      </View>

      {/* VISOR FLOTANTE / ACOPLABLE DE ANEXOS */}
      <AnexoOverlay
        anexo={activeAnexo}
        onClose={() => setActiveAnexo(null)}
        onSelectVerse={(v) => {
          const foundBook = books.find((b) => b.id === v.book_id);
          if (foundBook) {
            setSelectedBook(foundBook);
          }
          setSelectedChapter(v.chapter);
        }}
      />

      {/* CUERPO */}
      <View style={styles.mainContent}>
        <FlatList
          ref={versesListRef}
          data={verses}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.versesContainer}
          renderItem={({ item }) => {
            const hasExtras =
              item.footnotes.length > 0 || item.crossRefs.length > 0;
            const isExpanded = expandedVerseId === item.id;
            const linkedAnexos = chapterAnexos[item.verse] || [];
            const isFav = favoriteVerses.includes(item.verse);
            const personalNote = verseNotes[item.verse];

            return (
              <View style={styles.verseBlock}>
                {item.headings.map((heading: string, idx: number) => (
                  <Text
                    key={idx}
                    style={[
                      styles.sectionHeading,
                      { color: colors.text, fontSize: fontSize + 1 },
                    ]}
                  >
                    {heading}
                  </Text>
                ))}

                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => {
                    if (selectedBook) {
                      setStudyTarget({
                        bookId: selectedBook.id,
                        bookName: selectedBook.name,
                        chapter: selectedChapter,
                        verse: item.verse,
                        text: item.text,
                      });
                    }
                  }}
                >
                  <Text
                    style={{
                      fontSize,
                      lineHeight: Math.round(fontSize * 1.55),
                      color: colors.text,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: Math.max(11, fontSize - 4),
                        fontWeight: '700',
                        color: colors.primary,
                      }}
                    >
                      {item.verse}{' '}
                    </Text>
                   <Text
  style={
    isFav
      ? {
          backgroundColor: `${favoriteColor}${isDark ? '4D' : '33'}`,
        }
      : undefined
  }
>
  {item.text}
</Text>
                  </Text>
                </TouchableOpacity>

                {/* Nota personal con los mismos colores del tema asignado */}
                {personalNote ? (
                  <TouchableOpacity
                    style={[
                      styles.personalNoteBox,
                      {
                        backgroundColor: colors.sidebar,
                        borderColor: colors.border,
                        borderLeftColor: colors.primary,
                      },
                    ]}
                    onPress={() => {
                      if (selectedBook) {
                        setStudyTarget({
                          bookId: selectedBook.id,
                          bookName: selectedBook.name,
                          chapter: selectedChapter,
                          verse: item.verse,
                          text: item.text,
                        });
                      }
                    }}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={15}
                      color={colors.textSecondary}
                      style={{ marginTop: 2 }}
                    />
                    <Text style={{ fontSize: 13, color: colors.text, flex: 1 }}>
                      {personalNote}
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {/* Notas al pie / referencias cruzadas */}
                {hasExtras && (
                  <TouchableOpacity
                    style={{ marginTop: 4, alignSelf: 'flex-start' }}
                    onPress={() =>
                      setExpandedVerseId(isExpanded ? null : item.id)
                    }
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {isExpanded
                        ? 'Ocultar notas del texto [−]'
                        : 'Ver notas y referencias [+]'}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Botón de mapa/ilustración enlazada */}
                {linkedAnexos.length > 0 && (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginTop: 6,
                    }}
                  >
                    {linkedAnexos.map((anx) => (
                      <TouchableOpacity
                        key={anx.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                          alignSelf: 'flex-start',
                          backgroundColor: colors.primaryLight,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 12,
                        }}
                        onPress={() => setActiveAnexo(anx)}
                      >
                        <Ionicons
                          name="map-outline"
                          size={14}
                          color={colors.primary}
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: colors.primary,
                          }}
                        >
                          Ver ilustración: {anx.title}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {isExpanded && hasExtras && (
                  <View
                    style={[
                      styles.extrasBox,
                      {
                        backgroundColor: colors.sidebar,
                        borderLeftColor: colors.primary,
                      },
                    ]}
                  >
                    {item.footnotes.map((note: string, idx: number) => (
                      <Text
                        key={`fn-${idx}`}
                        style={[styles.footnoteText, { color: colors.text }]}
                      >
                        • {note}
                      </Text>
                    ))}
                    {item.crossRefs.map((ref: string, idx: number) => (
                      <Text
                        key={`xr-${idx}`}
                        style={[styles.xrefText, { color: colors.primary }]}
                      >
                        Ref: {ref}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            );
          }}
        />

        {/* BARRA VERTICAL DE CAPÍTULOS */}
        <View
          style={[
            styles.chapterSidebar,
            { backgroundColor: colors.sidebar, borderLeftColor: colors.border },
          ]}
        >
          <FlatList
            data={chaptersArray}
            keyExtractor={(item) => item.toString()}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isActive = item === selectedChapter;
              return (
                <TouchableOpacity
                  style={[
                    styles.chapterItem,
                    isActive && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setSelectedChapter(item)}
                >
                  <Text
                    style={[
                      styles.chapterItemText,
                      {
                        color: isActive
                          ? colors.onPrimary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>

      {/* MODAL DE FAVORITO / NOTA / COLECCIÓN */}
      <VerseStudyModal
        target={studyTarget}
        isFavorite={
          studyTarget ? favoriteVerses.includes(studyTarget.verse) : false
        }
        initialNote={studyTarget ? verseNotes[studyTarget.verse] || '' : ''}
        onClose={() => setStudyTarget(null)}
        onChanged={refreshUserAnnotations}
      />

      {/* MODAL LIBROS */}
      <Modal
        visible={bookModalVisible}
        animationType="slide"
        onRequestClose={() => setBookModalVisible(false)}
      >
        <SafeAreaView
          style={[styles.modalContainer, { backgroundColor: colors.surface }]}
        >
          <View
            style={[styles.modalHeader, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Seleccionar Libro
            </Text>
            <TouchableOpacity onPress={() => setBookModalVisible(false)}>
              <Text style={[styles.closeBtn, { color: colors.primary }]}>
                Cerrar
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
            {(['AT', 'NT'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  activeTab === tab && {
                    borderBottomWidth: 2,
                    borderBottomColor: colors.primary,
                  },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        activeTab === tab ? colors.primary : colors.textSecondary,
                    },
                  ]}
                >
                  {tab === 'AT' ? 'Antiguo Testamento' : 'Nuevo Testamento'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList
            data={filteredBooks}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => {
              const isSelected = selectedBook?.id === item.id;
              return (
                <TouchableOpacity
                  style={[
                    styles.bookListItem,
                    { borderBottomColor: colors.border },
                    isSelected && { backgroundColor: colors.primaryLight },
                  ]}
                  onPress={() => {
                    setSelectedBook(item);
                    setSelectedChapter(1);
                    setBookModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.bookListText,
                      {
                        color: isSelected ? colors.primary : colors.text,
                        fontWeight: isSelected ? '700' : '400',
                      },
                    ]}
                  >
                    {item.name}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    {item.chapters_count} caps.
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>

      {/* MODAL VERSIÓN */}
      <Modal
        visible={versionModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setVersionModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setVersionModalVisible(false)}
        >
          <View
            style={[styles.versionModalBox, { backgroundColor: colors.surface }]}
          >
            <Text style={[styles.versionModalTitle, { color: colors.text }]}>
              Elegir Versión
            </Text>
            {versions.map((v) => {
              const isSelected = selectedVersion?.id === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[
                    styles.versionOption,
                    { backgroundColor: colors.card },
                    isSelected && {
                      backgroundColor: colors.primaryLight,
                      borderWidth: 1,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => {
                    setSelectedVersion(v);
                    setVersionModalVisible(false);
                  }}
                >
                  <Text style={[styles.versionCode, { color: colors.text }]}>
                    {v.code}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    {v.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  bookSelectorBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  bookSelectorText: { fontSize: 18, fontWeight: '700' },
  versionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  versionPillText: { fontSize: 14, fontWeight: '600' },
  mainContent: { flex: 1, flexDirection: 'row' },
  versesContainer: { padding: 16, paddingBottom: 40 },
  verseBlock: { marginBottom: 12 },
  sectionHeading: { fontWeight: '700', marginTop: 14, marginBottom: 8 },
  personalNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 6,
    padding: 9,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: 6,
  },
  extrasBox: {
    marginTop: 6,
    padding: 10,
    borderLeftWidth: 3,
    borderRadius: 4,
  },
  footnoteText: { fontSize: 14, marginBottom: 4 },
  xrefText: { fontSize: 13, fontWeight: '500' },
  chapterSidebar: { width: 48, borderLeftWidth: 1 },
  chapterItem: { height: 44, justifyContent: 'center', alignItems: 'center' },
  chapterItemText: { fontSize: 14, fontWeight: '600' },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  closeBtn: { fontSize: 16, fontWeight: '600' },
  tabsRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  bookListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  bookListText: { fontSize: 16 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  versionModalBox: { borderRadius: 12, padding: 16 },
  versionModalTitle: { fontSize: 17, fontWeight: '700', marginBottom: 12 },
  versionOption: { padding: 12, borderRadius: 8, marginBottom: 8 },
  versionCode: { fontSize: 15, fontWeight: '700' },
});