import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useSettings } from '../context/SettingsContext';
import { useReader } from '../context/ReaderContext';
import { getAllAnexos, AnexoRecord, LinkedVerse } from '../db/anexoDb';
import { ANEXO_IMAGES } from '../data/anexosImages';
import AnexoOverlay from '../components/anexoOverlay';

const CATEGORIES = [
  { key: 'ALL', label: 'Todos' },
  { key: 'Profecías', label: 'Profecías' },
  { key: 'Vida y Parábolas', label: 'Vida y Parábolas' },
  { key: 'Mapas Históricos', label: 'Mapas' },
  { key: 'Templo y Santuario', label: 'Santuario' },
];

export default function AnexosScreen() {
  const { colors } = useSettings();
  const { goToPassage } = useReader();
  const navigation = useNavigation<any>();

  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<AnexoRecord[]>([]);
  const [selectedAnexo, setSelectedAnexo] = useState<AnexoRecord | null>(null);

  useEffect(() => {
    getAllAnexos(category, search).then(setItems);
  }, [category, search]);

  const jumpToVerse = (bookId: number, chapter: number) => {
    setSelectedAnexo(null);
    goToPassage(bookId, chapter);
    navigation.navigate('Biblia');
  };

  const formatVerseLabel = (v: LinkedVerse) =>
    v.verse_start === v.verse_end
      ? `${v.book_name} ${v.chapter}:${v.verse_start}`
      : `${v.book_name} ${v.chapter}:${v.verse_start}-${v.verse_end}`;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Anexos e Ilustraciones
        </Text>
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>
          {items.length} disponibles
        </Text>
      </View>

      {/* Buscador dentro de anexos */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Buscar mapa, profecía, Daniel, templo..."
            placeholderTextColor={colors.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Categorías */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <TouchableOpacity
                key={c.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setCategory(c.key)}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: active ? colors.onPrimary : colors.textSecondary,
                  }}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const imgSource = ANEXO_IMAGES[item.image_filename];
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSelectedAnexo(item)}
              >
                {imgSource && (
                  <Image
                    source={imgSource}
                    style={[styles.thumbnail, { backgroundColor: colors.sidebar }]}
                    resizeMode="cover"
                  />
                )}
                <View style={styles.cardBody}>
                  <Text style={[styles.periodTag, { color: colors.primary }]}>
                    {item.category} • {item.period}
                  </Text>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.cardSummary, { color: colors.textSecondary }]}
                  >
                    {item.summary}
                  </Text>
                </View>
              </TouchableOpacity>

              <View
                style={[styles.versesFooter, { borderTopColor: colors.border }]}
              >
                <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
                  Ir al pasaje:
                </Text>
                <View style={styles.verseChipsRow}>
                  {item.linkedVerses.map((v, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.verseLink,
                        { backgroundColor: colors.primaryLight },
                      ]}
                      onPress={() => jumpToVerse(v.book_id, v.chapter)}
                    >
                      <Ionicons
                        name="book-outline"
                        size={13}
                        color={colors.primary}
                      />
                      <Text
                        style={[styles.verseLinkText, { color: colors.primary }]}
                      >
                        {formatVerseLabel(v)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          );
        }}
      />

      <AnexoOverlay
        anexo={selectedAnexo}
        onClose={() => setSelectedAnexo(null)}
        onSelectVerse={(v) => jumpToVerse(v.book_id, v.chapter)}
      />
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  listContent: { padding: 16, paddingTop: 4, gap: 16, paddingBottom: 32 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbnail: { width: '100%', height: 180 },
  cardBody: { padding: 14, gap: 4 },
  periodTag: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  cardSummary: { fontSize: 14, lineHeight: 20 },
  versesFooter: {
    padding: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  footerLabel: { fontSize: 12, fontWeight: '600' },
  verseChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  verseLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  verseLinkText: { fontSize: 12, fontWeight: '700' },
});