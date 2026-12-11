import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  useSettings,
  THEME_PRESETS,
  FAVORITE_COLOR_OPTIONS,
} from '../context/SettingsContext';

export default function SettingsScreen() {
  const {
    themeId,
    setThemeId,
    fontSize,
    setFontSize,
    favoriteColor,
    setFavoriteColor,
    colors,
    isDark,
  } = useSettings();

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
        <Text style={[styles.title, { color: colors.text }]}>Ajustes</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* TEMAS DE COLOR */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.text }]}>
            Tema de lectura
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            Elegí la combinación de fondo y detalles de toda la app
          </Text>

          <View style={styles.themesGrid}>
            {THEME_PRESETS.map((preset) => {
              const selected = themeId === preset.id;
              return (
                <TouchableOpacity
                  key={preset.id}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: preset.colors.background,
                      borderColor: selected
                        ? colors.primary
                        : preset.colors.border,
                      borderWidth: selected ? 2 : 1,
                    },
                  ]}
                  onPress={() => setThemeId(preset.id)}
                >
                  <View style={styles.themeTopRow}>
                    {/* Muestra visual del tema */}
                    <View
                      style={[
                        styles.swatchCircle,
                        {
                          backgroundColor: preset.colors.primary,
                          borderColor: preset.colors.border,
                        },
                      ]}
                    />
                    {selected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={preset.colors.primary}
                      />
                    )}
                  </View>

                  <Text
                    style={[
                      styles.themeName,
                      { color: preset.colors.text },
                    ]}
                  >
                    {preset.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      color: preset.colors.textSecondary,
                    }}
                  >
                    {preset.subtitle}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* COLOR DE SUBRAYADO PARA FAVORITOS */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.text }]}>
  Color de resaltado (Favoritos)
</Text>
<Text
  style={{
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 12,
  }}
>
  Los versículos guardados como favoritos se resaltan con este color
</Text>

          <View style={styles.colorsRow}>
            {FAVORITE_COLOR_OPTIONS.map((opt) => {
              const isSelected = favoriteColor === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={styles.colorItem}
                  onPress={() => setFavoriteColor(opt.value)}
                >
                  <View
                    style={[
                      styles.colorDot,
                      {
                        backgroundColor: opt.value,
                        borderColor: isSelected ? colors.text : 'transparent',
                        borderWidth: isSelected ? 2.5 : 0,
                      },
                    ]}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    )}
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? colors.text : colors.textSecondary,
                    }}
                  >
                    {opt.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* TAMAÑO DE FUENTE + VISTA PREVIA */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.text, marginBottom: 12 }]}>
            Tamaño de texto ({fontSize} pt)
          </Text>

          <View style={styles.fontControls}>
            <TouchableOpacity
              style={[
                styles.fontBtn,
                { backgroundColor: colors.sidebar, borderColor: colors.border },
              ]}
              onPress={() => setFontSize(fontSize - 2)}
            >
              <Text style={[styles.fontBtnText, { color: colors.text }]}>
                A−
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.fontBtn,
                { backgroundColor: colors.sidebar, borderColor: colors.border },
              ]}
              onPress={() => setFontSize(17)}
            >
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                Normal
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.fontBtn,
                { backgroundColor: colors.sidebar, borderColor: colors.border },
              ]}
              onPress={() => setFontSize(fontSize + 2)}
            >
              <Text style={[styles.fontBtnText, { color: colors.text }]}>
                A+
              </Text>
            </TouchableOpacity>
          </View>

          {/* VISTA PREVIA EN VIVO */}
          <View
            style={[
              styles.previewBox,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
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
                1{' '}
              </Text>
              <Text
  style={{
    backgroundColor: `${favoriteColor}${isDark ? '4D' : '33'}`,
  }}
>
  En el principio, Dios creó los cielos y la tierra.
</Text>
            </Text>

            <View
              style={[
                styles.previewNote,
                {
                  backgroundColor: colors.sidebar,
                  borderColor: colors.border,
                  borderLeftColor: colors.primary,
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={14}
                color={colors.textSecondary}
              />
              <Text style={{ fontSize: 13, color: colors.text, flex: 1 }}>
                Ejemplo de nota personal integrada al tema.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 56,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  card: { padding: 16, borderRadius: 12, borderWidth: 1 },
  label: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  themeOption: {
    width: '48%',
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  themeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  swatchCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
  },
  themeName: { fontSize: 14, fontWeight: '700' },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  colorItem: {
    alignItems: 'center',
    gap: 4,
  },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fontControls: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  fontBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fontBtnText: { fontSize: 18, fontWeight: '700' },
  previewBox: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 10 },
  previewNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderLeftWidth: 3,
  },
});