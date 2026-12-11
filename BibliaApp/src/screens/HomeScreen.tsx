import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useSettings } from '../context/SettingsContext';
import { useReader } from '../context/ReaderContext';
import { getVerseOfTheDay, DailyVerse } from '../db/biblieDb';
import { getReadingStats, AllStats } from '../db/userDb';

type PeriodKey = 'daily' | 'weekly' | 'monthly' | 'yearly';

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'daily', label: 'Hoy' },
  { key: 'weekly', label: 'Semana' },
  { key: 'monthly', label: 'Mes' },
  { key: 'yearly', label: 'Año' },
];

function formatSpanishDate(): string {
  const now = new Date();
  const formatted = now.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export default function HomeScreen() {
  const { colors } = useSettings();
  const { selectedVersion, goToPassage, loading } = useReader();
  const navigation = useNavigation<any>();

  const [dailyVerse, setDailyVerse] = useState<DailyVerse | null>(null);
  const [stats, setStats] = useState<AllStats | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>('daily');

  useFocusEffect(
    useCallback(() => {
      async function loadHome() {
        if (selectedVersion) {
          const verse = await getVerseOfTheDay(selectedVersion.id);
          setDailyVerse(verse);
        }
        const s = await getReadingStats();
        setStats(s);
      }
      if (!loading) {
        loadHome();
      }
    }, [selectedVersion, loading])
  );

  const currentStats = stats ? stats[selectedPeriod] : { minutes: 0, chapters: 0, daysActive: 0 };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* SALUDO Y FECHA */}
        <View style={styles.headerBlock}>
          <Text style={[styles.dateText, { color: colors.textSecondary }]}>
            {formatSpanishDate()}
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>Inicio</Text>
        </View>

        {/* VERSÍCULO DEL DÍA */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.badgeRow}>
              <Ionicons name="sunny-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardLabel, { color: colors.primary }]}>
                VERSÍCULO DEL DÍA
              </Text>
            </View>
            {selectedVersion && (
              <Text style={[styles.versionTag, { color: colors.textSecondary }]}>
                {selectedVersion.code}
              </Text>
            )}
          </View>

          {!dailyVerse ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
          ) : (
            <>
              <Text style={[styles.verseText, { color: colors.text }]}>
                “{dailyVerse.text}”
              </Text>
              <Text style={[styles.verseRef, { color: colors.textSecondary }]}>
                — {dailyVerse.book_name} {dailyVerse.chapter}:{dailyVerse.verse}
              </Text>

              <TouchableOpacity
                style={[styles.readBtn, { backgroundColor: colors.primaryLight }]}
                onPress={() => {
                  goToPassage(dailyVerse.book_id, dailyVerse.chapter);
                  navigation.navigate('Biblia');
                }}
              >
                <Text style={[styles.readBtnText, { color: colors.primary }]}>
                  Leer capítulo completo
                </Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* ESTADÍSTICAS DE LECTURA */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.badgeRow}>
            <Ionicons name="stats-chart-outline" size={18} color={colors.primary} />
            <Text style={[styles.cardLabel, { color: colors.primary }]}>
              TU ACTIVIDAD DE LECTURA
            </Text>
          </View>

          {/* Selector Diario / Semanal / Mensual / Anual */}
          <View
            style={[
              styles.segmentRow,
              { backgroundColor: colors.sidebar, borderColor: colors.border },
            ]}
          >
            {PERIODS.map((p) => {
              const active = selectedPeriod === p.key;
              return (
                <TouchableOpacity
                  key={p.key}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setSelectedPeriod(p.key)}
                >
                  <Text
                    style={[
                        styles.segmentText,
                        { color: active ? colors.onPrimary : colors.textSecondary },
                    ]}
                    >
                    {p.label}
                    </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Métricas */}
          <View style={styles.metricsRow}>
            <View style={[styles.metricBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {currentStats.minutes}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                Minutos
              </Text>
            </View>

            <View style={[styles.metricBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {currentStats.chapters}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                Capítulos
              </Text>
            </View>

            <View style={[styles.metricBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {currentStats.daysActive}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                {currentStats.daysActive === 1 ? 'Día activo' : 'Días activos'}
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
  scrollContent: { padding: 16, gap: 16 },
  headerBlock: { marginBottom: 4 },
  dateText: { fontSize: 13, fontWeight: '500', marginBottom: 2 },
  title: { fontSize: 26, fontWeight: '800' },
  card: { padding: 16, borderRadius: 14, borderWidth: 1 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  versionTag: { fontSize: 12, fontWeight: '600' },
  verseText: { fontSize: 18, lineHeight: 28, fontStyle: 'italic', marginBottom: 10 },
  verseRef: { fontSize: 14, fontWeight: '600', textAlign: 'right', marginBottom: 14 },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  readBtnText: { fontSize: 14, fontWeight: '600' },
  segmentRow: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    marginTop: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13, fontWeight: '600' },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricBox: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  metricValue: { fontSize: 24, fontWeight: '800', marginBottom: 2 },
  metricLabel: { fontSize: 12, fontWeight: '500' },
});