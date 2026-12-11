import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnexoRecord, LinkedVerse } from '../db/anexoDb';
import { ANEXO_IMAGES } from '../data/anexosImages';
import { useSettings } from '../context/SettingsContext';

interface AnexoOverlayProps {
  anexo: AnexoRecord | null;
  onClose: () => void;
  onSelectVerse?: (verse: LinkedVerse) => void;
}

export default function AnexoOverlay({
  anexo,
  onClose,
  onSelectVerse,
}: AnexoOverlayProps) {
  const { colors } = useSettings();
  const [dockedMode, setDockedMode] = useState(false);

  if (!anexo) return null;

  const imgSource = ANEXO_IMAGES[anexo.image_filename];

  const formatVerseLabel = (v: LinkedVerse) =>
    v.verse_start === v.verse_end
      ? `${v.book_name} ${v.chapter}:${v.verse_start}`
      : `${v.book_name} ${v.chapter}:${v.verse_start}-${v.verse_end}`;

  const openSourceUrl = () => {
    if (anexo.source_url) {
      Linking.openURL(anexo.source_url);
    }
  };

  if (dockedMode) {
    return (
      <View
        style={[
          styles.dockedContainer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.dockedHeader}>
          <Text
            numberOfLines={1}
            style={[styles.dockedTitle, { color: colors.text }]}
          >
            {anexo.title}
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.primaryLight }]}
              onPress={() => setDockedMode(false)}
            >
              <Ionicons name="expand-outline" size={16} color={colors.primary} />
              <Text style={[styles.iconBtnText, { color: colors.primary }]}>
                Ampliar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.closeCircle, { backgroundColor: colors.sidebar }]}
              onPress={onClose}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {imgSource && (
          <Image
            source={imgSource}
            style={styles.dockedImage}
            resizeMode="contain"
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.fullOverlay}>
      <View
        style={[
          styles.fullCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View
          style={[styles.modalHeader, { borderBottomColor: colors.border }]}
        >
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.categoryTag, { color: colors.primary }]}>
              {anexo.category} • {anexo.period}
            </Text>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {anexo.title}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.closeCircle, { backgroundColor: colors.sidebar }]}
            onPress={onClose}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.modalBody}>
          <View
            style={[
              styles.imageWrapper,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            {imgSource && (
              <Image
                source={imgSource}
                style={styles.fullImage}
                resizeMode="contain"
              />
            )}
          </View>

          {onSelectVerse && (
            <TouchableOpacity
              style={[
                styles.dockBtn,
                {
                  backgroundColor: colors.primaryLight,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setDockedMode(true)}
            >
              <Ionicons name="albums-outline" size={18} color={colors.primary} />
              <Text style={[styles.dockBtnText, { color: colors.primary }]}>
                Fijar arriba y seguir leyendo el capítulo
              </Text>
            </TouchableOpacity>
          )}

          <Text style={[styles.summaryText, { color: colors.text }]}>
            {anexo.summary}
          </Text>
          <Text style={[styles.detailsText, { color: colors.textSecondary }]}>
            {anexo.details}
          </Text>

          {/* Enlace a la fuente original */}
          {anexo.source_url ? (
            <TouchableOpacity
              style={[
                styles.sourceBox,
                {
                  backgroundColor: colors.sidebar,
                  borderColor: colors.border,
                },
              ]}
              onPress={openSourceUrl}
            >
              <Ionicons name="globe-outline" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.sourceLabel, { color: colors.textSecondary }]}>
                  Fuente y detalles adicionales:
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.sourceName, { color: colors.primary }]}
                >
                  {anexo.source_name || anexo.source_url}
                </Text>
              </View>
              <Ionicons name="open-outline" size={16} color={colors.primary} />
            </TouchableOpacity>
          ) : null}

          {onSelectVerse && (
            <View style={styles.linksSection}>
              <Text style={[styles.linksTitle, { color: colors.text }]}>
                Pasajes relacionados:
              </Text>
              <View style={styles.chipsRow}>
                {anexo.linkedVerses.map((v, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.verseChip,
                      {
                        backgroundColor: colors.sidebar,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      onSelectVerse(v);
                      setDockedMode(true);
                    }}
                  >
                    <Ionicons
                      name="book-outline"
                      size={14}
                      color={colors.primary}
                    />
                    <Text style={[styles.chipText, { color: colors.primary }]}>
                      {formatVerseLabel(v)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockedContainer: {
    height: 230,
    borderBottomWidth: 2,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  dockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  dockedTitle: { flex: 1, fontSize: 14, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  iconBtnText: { fontSize: 12, fontWeight: '700' },
  dockedImage: { flex: 1, width: '100%', borderRadius: 8 },
  fullOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 16,
    zIndex: 50,
  },
  fullCard: {
    maxHeight: '88%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
  },
  categoryTag: { fontSize: 11, fontWeight: '700', marginBottom: 2 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: { padding: 14, gap: 12 },
  imageWrapper: {
    height: 220,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fullImage: { width: '100%', height: '100%' },
  dockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  dockBtnText: { fontSize: 13, fontWeight: '700' },
  summaryText: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  detailsText: { fontSize: 14, lineHeight: 21 },
  sourceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  sourceLabel: { fontSize: 11, fontWeight: '600' },
  sourceName: { fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
  linksSection: { marginTop: 4, gap: 8 },
  linksTitle: { fontSize: 14, fontWeight: '700' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  verseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
});