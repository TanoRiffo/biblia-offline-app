import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { SettingsProvider, useSettings } from './src/context/SettingsContext';
import { ReaderProvider } from './src/context/ReaderContext';

import HomeScreen from './src/screens/HomeScreen';
import ReaderScreen from './src/screens/ReaderScreen';
import SearchScreen from './src/screens/SearchScreen';
import SavedScreen from './src/screens/savedScreen';
//import AnexosScreen from './src/screens/AnexosScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

function MainTabs() {
  const { colors, isDark } = useSettings();

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <NavigationContainer>
        <Tab.Navigator
          initialRouteName="Inicio"
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
            tabBarItemStyle: { paddingHorizontal: 0 },
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
            tabBarIcon: ({ color, size }) => {
              const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
                Inicio: 'home-outline',
                Biblia: 'book-outline',
                Buscar: 'search-outline',
                Guardados: 'bookmark-outline',
                Anexos: 'map-outline',
                Ajustes: 'settings-outline',
              };
              return (
                <Ionicons
                  name={icons[route.name]}
                  size={size - 2}
                  color={color}
                />
              );
            },
          })}
        >
          <Tab.Screen name="Inicio" component={HomeScreen} />
          <Tab.Screen name="Biblia" component={ReaderScreen} />
          <Tab.Screen name="Buscar" component={SearchScreen} />
          <Tab.Screen name="Guardados" component={SavedScreen} />
         {/*<Tab.Screen name="Anexos" component={AnexosScreen} /> */} 
          <Tab.Screen name="Ajustes" component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ReaderProvider>
          <MainTabs />
        </ReaderProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}