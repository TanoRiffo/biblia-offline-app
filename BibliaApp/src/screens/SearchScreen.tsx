import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useSettings } from '../context/SettingsContext';
import { useReader } from '../context/ReaderContext';
import {
  searchVersesByKeyword,
  getVersesByRefs,
  SearchResult,
} from '../db/biblieDb';
import { BIBLE_TOPICS, BibleTopic } from '../data/topics';

type SearchMode = 'keyword' | 'topics';
type TestamentFilter = 'ALL' | 'AT' | 'NT';

export default function SearchScreen() {
  const { colors, fontSize } = useSettings();
  const { selectedVersion, goToPassage } = useReader();
  const navigation = useNavigation<any>();

  const [mode, setMode] = useState<SearchMode>('keyword');

  // Estado búsqueda por palabra
  const [query, setQuery] = useState('');
  const [testamentFilter, setTestamentFilter] = useState<TestamentFilter>('ALL');
  const [keywordResults, setKeywordResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Estado búsqueda por tema
  const [selectedTopic, setSelectedTopic] = useState<BibleTopic | null>(null);
  const [topicVerses, setTopicVerses] = useState<SearchResult[]>([]);
  const [loadingTopic, setLoadingTopic] = useState(false);

  // Ejecutar búsqueda por palabra con pequeño debounce
  useEffect(() => {
    if (mode !== 'keyword' || !selectedVersion) return;

    if (query.trim().length < 2) {
      setKeywordResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchVersesByKeyword(
          selectedVersion.id,
          query,
          testamentFilter
        );
        setKeywordResults(res);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, testamentFilter, selectedVersion, mode]);

  // Cargar versículos cuando se selecciona un tema (o cambia de versión)
  useEffect(() => {
    if (!selectedTopic || !selectedVersion) return;

    async function loadTopic() {
      setLoadingTopic(true);
      try {
        const res = await getVersesByRefs(
          selectedVersion!.id,
          selectedTopic!.refs
        );
        setTopicVerses(res);
      } finally {
        setLoadingTopic(false);
      }
    }
    loadTopic();
  }, [selectedTopic, selectedVersion]);

  const openInReader = (bookId: number, chapter: number) => {
    goToPassage(bookId, chapter);
    navigation.navigate('Biblia');
  };

  // Resaltar término buscado dentro del texto
  const renderHighlightedText = (text: string, highlight: string) => {
    const clean = highlight.trim();
    if (!clean) return <Text style={{ color: colors.text }}>{text}</Text>;

    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

    return (
      <Text style={{ fontSize: Math.max(15, fontSize - 1), lineHeight: 23, color: colors.text }}>
        {parts.map((part, idx) =>
          part.toLowerCase() === clean.toLowerCase() ? (
            <Text
              key={idx}
              style={{
                backgroundColor: colors.primaryLight,
                color: colors.primary,
                fontWeight: '700',
              }}
            >
              {part}
            </Text>
          ) : (
            <Text key={idx}>{part}</Text>
          )
        )}
      </Text>
    );
  };

  const renderVerseCard = ({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      style={[
        styles.resultCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      onPress={() => openInReader(item.book_id, item.chapter)}
    >
      <View style={styles.resultHeader}>
        <Text style={[styles.resultRef, { color: colors.primary }]}>
          {item.book_name} {item.chapter}:{item.verse}
        </Text>
        <Ionicons name="open-outline" size={15} color={colors.textSecondary} />
      </View>

      {mode === 'keyword' ? (
        renderHighlightedText(item.text, query)
      ) : (
        <Text
          style={{
            fontSize: Math.max(15, fontSize - 1),
            lineHeight: 23,
            color: colors.text,
          }}
        >
          {item.text}
        </Text>
      )}
    </TouchableOpacity>
  );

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
        <Text style={[styles.title, { color: colors.text }]}>Buscar</Text>
        {selectedVersion && (
          <View
            style={[
              styles.versionBadge,
              { backgroundColor: colors.primaryLight },
            ]}
          >
            <Text style={[styles.versionBadgeText, { color: colors.primary }]}>
              {selectedVersion.code}
            </Text>
          </View>
        )}
      </View>

      {/* SELECTOR DE MODO (POR PALABRA / POR TEMA) */}
      <View style={styles.modeWrapper}>
        <View
          style={[
            styles.segmentRow,
            { backgroundColor: colors.sidebar, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              mode === 'keyword' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setMode('keyword')}
          >
            <Text
              style={[
                styles.segmentText,
                 // Botón Por Palabra:
                { color: mode === 'keyword' ? colors.onPrimary : colors.textSecondary }

              ]}
            >
              Por Palabra
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              mode === 'topics' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setMode('topics')}
          >
            <Text
              style={[
                styles.segmentText,
               
                // Botón Por Tema:
                { color: mode === 'topics' ? colors.onPrimary : colors.textSecondary }
              ]}
            >
              Por Tema
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* CONTENIDO MODO 1: POR PALABRA */}
      {mode === 'keyword' ? (
        <View style={styles.flex}>
          <View style={styles.searchControls}>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Ej: amor, fe, principio, paz..."
                placeholderTextColor={colors.textSecondary}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Filtro AT / NT */}
            <View style={styles.filterRow}>
              {(
                [
                  { key: 'ALL', label: 'Toda la Biblia' },
                  { key: 'AT', label: 'Antiguo Test.' },
                  { key: 'NT', label: 'Nuevo Test.' },
                ] as const
              ).map((f) => {
                const active = testamentFilter === f.key;
                return (
                  <TouchableOpacity
                    key={f.key}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active
                          ? colors.primaryLight
                          : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setTestamentFilter(f.key)}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {searching ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginTop: 30 }}
            />
          ) : query.trim().length < 2 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="search"
                size={40}
                color={colors.textSecondary}
              />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Escribí al menos 2 letras para buscar en {selectedVersion?.name}
              </Text>
            </View>
          ) : keywordResults.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No se encontraron versículos con “{query}”.
              </Text>
            </View>
          ) : (
            <FlatList
              data={keywordResults}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={
                <Text
                  style={[styles.countText, { color: colors.textSecondary }]}
                >
                  {keywordResults.length === 80
                    ? 'Mostrando los primeros 80 resultados'
                    : `${keywordResults.length} resultados encontrados`}
                </Text>
              }
              renderItem={renderVerseCard}
            />
          )}
        </View>
      ) : (
        /* CONTENIDO MODO 2: POR TEMA */
        <View style={styles.flex}>
          {!selectedTopic ? (
            <FlatList
              data={BIBLE_TOPICS}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.topicCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setSelectedTopic(item)}
                >
                  <View
                    style={[
                      styles.topicIconBox,
                      { backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.topicInfo}>
                    <Text style={[styles.topicTitle, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    <Text
                      style={{ fontSize: 13, color: colors.textSecondary }}
                    >
                      {item.description}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
            />
          ) : (
            <View style={styles.flex}>
              {/* Cabecera del tema seleccionado */}
              <View style={styles.topicDetailHeader}>
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    setSelectedTopic(null);
                    setTopicVerses([]);
                  }}
                >
                  <Ionicons
                    name="arrow-back"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={[styles.backText, { color: colors.primary }]}>
                    Todos los temas
                  </Text>
                </TouchableOpacity>

                <Text
                  style={[styles.selectedTopicTitle, { color: colors.text }]}
                >
                  {selectedTopic.title}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                  {selectedTopic.description}
                </Text>
              </View>

              {loadingTopic ? (
                <ActivityIndicator
                  color={colors.primary}
                  style={{ marginTop: 30 }}
                />
              ) : (
                <FlatList
                  data={topicVerses}
                  keyExtractor={(item) => item.id.toString()}
                  contentContainerStyle={styles.listContent}
                  renderItem={renderVerseCard}
                />
              )}
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' },
  versionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  versionBadgeText: { fontSize: 12, fontWeight: '700' },
  modeWrapper: { paddingHorizontal: 16, paddingTop: 12 },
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
  segmentText: { fontSize: 14, fontWeight: '600' },
  searchControls: { padding: 16, paddingBottom: 8, gap: 10 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  input: { flex: 1, fontSize: 15 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  listContent: { padding: 16, paddingTop: 8, gap: 10, paddingBottom: 30 },
  countText: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  resultCard: { padding: 14, borderRadius: 12, borderWidth: 1 },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  resultRef: { fontSize: 14, fontWeight: '700' },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 10,
  },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  topicIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicInfo: { flex: 1, gap: 2 },
  topicTitle: { fontSize: 16, fontWeight: '700' },
  topicDetailHeader: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  backText: { fontSize: 14, fontWeight: '600' },
  selectedTopicTitle: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
});