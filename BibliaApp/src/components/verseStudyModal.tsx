import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../context/SettingsContext';
import {
  toggleFavoriteVerse,
  saveVerseNote,
  getCollections,
  createCollection,
  addOrUpdateVerseInCollection,
  getVerseCollectionIds,
  StudyCollection,
} from '../db/userDb';

export interface ActiveStudyVerse {
  bookId: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}

interface VerseStudyModalProps {
  target: ActiveStudyVerse | null;
  isFavorite: boolean;
  initialNote: string;
  onClose: () => void;
  onChanged: () => void;
}

export default function VerseStudyModal({
  target,
  isFavorite,
  initialNote,
  onClose,
  onChanged,
}: VerseStudyModalProps) {
  const { colors, favoriteColor } = useSettings();

  const [fav, setFav] = useState(isFavorite);
  const [note, setNote] = useState(initialNote);

  // Colecciones
  const [collections, setCollections] = useState<StudyCollection[]>([]);
  const [assignedIds, setAssignedIds] = useState<number[]>([]);
  const [selectedColId, setSelectedColId] = useState<number | null>(null);
  const [collectionNote, setCollectionNote] = useState('');

  // Crear colección rápida
  const [creatingNew, setCreatingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (!target) return;
    setFav(isFavorite);
    setNote(initialNote);
    setCollectionNote(initialNote);
    setSelectedColId(null);
    setCreatingNew(false);
    setNewTitle('');
    setNewDesc('');
    setFeedbackMsg('');

    Promise.all([
      getCollections(),
      getVerseCollectionIds(target.bookId, target.chapter, target.verse),
    ]).then(([cols, ids]) => {
      setCollections(cols);
      setAssignedIds(ids);
    });
  }, [target, isFavorite, initialNote]);

  if (!target) return null;

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 2200);
  };

  const handleToggleFav = async () => {
    const next = await toggleFavoriteVerse(
      target.bookId,
      target.chapter,
      target.verse
    );
    setFav(next);
    onChanged();
    showToast(next ? 'Agregado a Favoritos' : 'Quitado de Favoritos');
  };
  const handleSaveGeneralNote = async () => {
    await saveVerseNote(target.bookId, target.chapter, target.verse, note);
    onChanged();
    showToast(note.trim() ? 'Nota guardada' : 'Nota eliminada');
  };

  const handleCreateAndAssign = async () => {
    if (!newTitle.trim()) return;
    const newId = await createCollection(newTitle, newDesc);
    await addOrUpdateVerseInCollection(
      newId,
      target.bookId,
      target.chapter,
      target.verse,
      collectionNote
    );
    const [cols, ids] = await Promise.all([
      getCollections(),
      getVerseCollectionIds(target.bookId, target.chapter, target.verse),
    ]);
    setCollections(cols);
    setAssignedIds(ids);
    setCreatingNew(false);
    setNewTitle('');
    setNewDesc('');
    onChanged();
    showToast('Carpeta creada y versículo guardado');
  };

  const handleAssignToSelected = async () => {
    if (!selectedColId) return;
    await addOrUpdateVerseInCollection(
      selectedColId,
      target.bookId,
      target.chapter,
      target.verse,
      collectionNote
    );
    const ids = await getVerseCollectionIds(
      target.bookId,
      target.chapter,
      target.verse
    );
    setAssignedIds(ids);
    setSelectedColId(null);
    onChanged();
    showToast('Guardado en la colección');
  };

  return (
    <Modal
      visible={!!target}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Cabecera */}
          <View
            style={[styles.header, { borderBottomColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.refTitle, { color: colors.primary }]}>
                {target.bookName} {target.chapter}:{target.verse}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.versePreview, { color: colors.textSecondary }]}
              >
                “{target.text}”
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.sidebar }]}
              onPress={onClose}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {feedbackMsg ? (
            <View
              style={[styles.toastBar, { backgroundColor: colors.primaryLight }]}
            >
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                {feedbackMsg}
              </Text>
            </View>
          ) : null}

          <ScrollView contentContainerStyle={styles.body}>
        {/* 1. BOTÓN FAVORITO (RESALTADO) */}
<TouchableOpacity
  style={[
    styles.favBtn,
    {
      backgroundColor: fav ? colors.sidebar : colors.background,
      borderColor: fav ? favoriteColor : colors.border,
      borderWidth: fav ? 2 : 1,
    },
  ]}
  onPress={handleToggleFav}
>
  <Ionicons
    name={fav ? 'brush' : 'brush-outline'}
    size={20}
    color={fav ? favoriteColor : colors.text}
  />
  <Text
    style={{
      fontSize: 15,
      fontWeight: '700',
      color: fav ? favoriteColor : colors.text,
    }}
  >
    {fav ? 'Resaltado en Favoritos' : 'Resaltar como Favorito'}
  </Text>
</TouchableOpacity>

            {/* 2. NOTA PERSONAL EN EL VERSÍCULO */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Nota personal en este versículo
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Escribí una reflexión o apunte que se verá debajo del versículo..."
                placeholderTextColor={colors.textSecondary}
                multiline
                value={note}
                onChangeText={setNote}
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveGeneralNote}
              >
                <Text style={[styles.saveBtnText, { color: colors.onPrimary }]}>Guardar Nota</Text>
              </TouchableOpacity>
            </View>

            {/* 3. AGREGAR A UNA COLECCIÓN / CARPETA */}
            <View
              style={[
                styles.section,
                { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Guardar en Colección (Carpeta)
                </Text>
                <TouchableOpacity onPress={() => setCreatingNew(!creatingNew)}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                    {creatingNew ? 'Cancelar' : '+ Nueva carpeta'}
                  </Text>
                </TouchableOpacity>
              </View>

              {creatingNew ? (
                <View
                  style={[
                    styles.newFolderBox,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.input,
                      { borderColor: colors.border, color: colors.text },
                    ]}
                    placeholder="Título (ej: Predicación sobre la Fe)"
                    placeholderTextColor={colors.textSecondary}
                    value={newTitle}
                    onChangeText={setNewTitle}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      { borderColor: colors.border, color: colors.text },
                    ]}
                    placeholder="Descripción breve de la carpeta (opcional)"
                    placeholderTextColor={colors.textSecondary}
                    value={newDesc}
                    onChangeText={setNewDesc}
                  />
                  <TextInput
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    placeholder="Nota de este versículo dentro de la carpeta..."
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    value={collectionNote}
                    onChangeText={setCollectionNote}
                  />
                  <TouchableOpacity
                    style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                    onPress={handleCreateAndAssign}
                  >
                    <Text style={[styles.saveBtnText, { color: colors.onPrimary }]}>
                      Crear carpeta y guardar versículo
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : collections.length === 0 ? (
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                  Todavía no creaste ninguna colección. Tocá “+ Nueva carpeta” para armar tu primer estudio o predicación.
                </Text>
              ) : (
                <>
                  <View style={styles.chipsWrap}>
                    {collections.map((c) => {
                      const isAssigned = assignedIds.includes(c.id);
                      const isSelected = selectedColId === c.id;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          style={[
                            styles.folderChip,
                            {
                              backgroundColor: isSelected
                                ? colors.primary
                                : isAssigned
                                ? colors.primaryLight
                                : colors.sidebar,
                              borderColor:
                                isSelected || isAssigned
                                  ? colors.primary
                                  : colors.border,
                            },
                          ]}
                          onPress={() => setSelectedColId(c.id)}
                        >
                          <Ionicons
                            name={isAssigned ? 'folder' : 'folder-outline'}
                            size={15}
                            color={
                              isSelected
                                ? colors.onPrimary
                                : isAssigned
                                ? colors.primary
                                : colors.textSecondary
                            }
                          />
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: isSelected
                                ? '#FFFFFF'
                                : isAssigned
                                ? colors.primary
                                : colors.text,
                            }}
                          >
                            {c.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {selectedColId && (
                    <View style={{ marginTop: 10, gap: 8 }}>
                      <TextInput
                        style={[
                          styles.textArea,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        placeholder="Nota para este versículo dentro de la carpeta..."
                        placeholderTextColor={colors.textSecondary}
                        multiline
                        value={collectionNote}
                        onChangeText={setCollectionNote}
                      />
                      <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                        onPress={handleAssignToSelected}
                      >
                        <Text style={[styles.saveBtnText, { color: colors.onPrimary }]}>
                          Guardar en carpeta seleccionada
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  refTitle: { fontSize: 17, fontWeight: '800', marginBottom: 2 },
  versePreview: { fontSize: 13, fontStyle: 'italic' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toastBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  body: { padding: 16, gap: 16, paddingBottom: 34 },
  favBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  section: { gap: 8 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  textArea: {
    minHeight: 74,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  saveBtn: {
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  newFolderBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  folderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
});