import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme as useSystemScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { TemaProvider, useTema } from '@/context/tema-context';
import { UsuarioProvider } from '@/context/usuario-context';
import { initDB } from '@/db';

function AppContent() {
  const { modo } = useTema();
  const system = useSystemScheme();
  const scheme = modo === 'system' ? (system ?? 'light') : modo;

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="medicion"
          options={{ presentation: 'modal', headerShown: true, title: 'Nueva Medición', headerBackTitle: 'Cancelar' }}
        />
        <Stack.Screen
          name="perfil/nuevo"
          options={{ presentation: 'modal', headerShown: true, title: 'Nuevo Perfil', headerBackTitle: 'Cancelar' }}
        />
        <Stack.Screen
          name="perfil/[id]"
          options={{ presentation: 'modal', headerShown: true, title: 'Editar Perfil', headerBackTitle: 'Cancelar' }}
        />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="body-scale.db" onInit={initDB}>
      <TemaProvider>
        <UsuarioProvider>
          <AppContent />
        </UsuarioProvider>
      </TemaProvider>
    </SQLiteProvider>
  );
}
