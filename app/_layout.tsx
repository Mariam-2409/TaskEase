import 'expo-crypto';
import 'react-native-get-random-values';

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-get-random-values';
import 'react-native-reanimated';
// Initialize WebCrypto API via expo-crypto
import 'expo-crypto';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { initializeDatabase } from '@/src/database/migrations';
import { AppStack } from '@/src/navigation/AppStack';
import { AuthStack } from '@/src/navigation/AuthStack';
import { useAuthStore } from '@/src/state/authStore';
import { useKeyStore } from '@/src/state/keyStore';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const bootstrapKeys = useKeyStore((state) => state.bootstrap);
  const [dbInitialized, setDbInitialized] = useState(false);

  useEffect(() => {
    // Initialize database
    initializeDatabase()
      .then(() => {
        setDbInitialized(true);
        // Bootstrap auth first
        bootstrap().then(() => {
          // Then bootstrap keys if authenticated
          if (useAuthStore.getState().isAuthenticated) {
            bootstrapKeys();
          }
        });
      })
      .catch((error) => {
        console.error('Failed to initialize database:', error);
        setDbInitialized(true); // Continue anyway
        bootstrap().then(() => {
          if (useAuthStore.getState().isAuthenticated) {
            bootstrapKeys();
          }
        });
      });
  }, [bootstrap, bootstrapKeys]);

  if (isLoading || !dbInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {isAuthenticated ? <AppStack /> : <AuthStack />}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
