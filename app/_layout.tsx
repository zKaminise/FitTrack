import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { LocaleProvider } from '@/i18n/LocaleProvider';
import { StoreProvider } from '@/data/store';
import { AppStoreProvider, useApp } from '@/data/appStore';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { SupabaseSyncProvider } from '@/data/SupabaseSyncProvider';
import { DevSyncPanel } from '@/components/DevSyncPanel';

/**
 * Root layout — provider stack (§94: theme → data → nav) plus the route guard
 * that enforces auth and onboarding completion (§5, §6).
 */
function RootStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="session" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="exercise/[id]" options={{ title: 'Exercício' }} />
      <Stack.Screen name="add-exercise" options={{ title: 'Adicionar exercício', presentation: 'modal' }} />
      <Stack.Screen name="history/[templateId]" options={{ title: 'Histórico' }} />
      <Stack.Screen name="workout/[id]" options={{ title: 'Editar treino' }} />
      <Stack.Screen name="workout/new" options={{ title: 'Novo treino', presentation: 'modal' }} />
      <Stack.Screen name="program/schedule" options={{ title: 'Programação' }} />
      <Stack.Screen name="program/periodization" options={{ title: 'Periodização' }} />
      <Stack.Screen name="meals/add" options={{ title: 'Adicionar alimento', presentation: 'modal' }} />
      <Stack.Screen name="user/[id]" options={{ title: 'Perfil' }} />
      <Stack.Screen name="club/[id]" options={{ title: 'Clube' }} />
      <Stack.Screen name="settings/index" options={{ title: 'Configurações' }} />
      <Stack.Screen name="settings/integrations" options={{ title: 'Integrações' }} />
      <Stack.Screen name="settings/blocked" options={{ title: 'Bloqueados' }} />
      <Stack.Screen name="pro" options={{ title: 'FitTrack PRO', presentation: 'modal' }} />
      <Stack.Screen name="coach/index" options={{ title: 'Coach' }} />
      <Stack.Screen name="coach/nutrition" options={{ title: 'Plano alimentar' }} />
      <Stack.Screen name="referrals" options={{ title: 'Indicações' }} />
      <Stack.Screen name="search" options={{ title: 'Buscar' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notificações' }} />
      <Stack.Screen name="create-post" options={{ title: 'Nova publicação', presentation: 'modal' }} />
      <Stack.Screen name="admin/index" options={{ title: 'Administração' }} />
      <Stack.Screen name="profile/edit" options={{ title: 'Editar perfil' }} />
      <Stack.Screen name="body/weight" options={{ title: 'Peso corporal' }} />
      <Stack.Screen name="club/new" options={{ title: 'Criar clube', presentation: 'modal' }} />
      <Stack.Screen name="club/challenge-new" options={{ title: 'Novo desafio', presentation: 'modal' }} />
      <Stack.Screen name="admin/import-exercises" options={{ title: 'Importar exercícios' }} />
      <Stack.Screen name="legal/[doc]" options={{ title: 'Legal' }} />
    </Stack>
  );
}

/** Redirects based on auth + onboarding state. */
function AuthGate({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const { isAuthenticated, loading } = useAuth();
  const { onboarding, hydrated } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || !hydrated) return;
    const group = segments[0];
    const inAuth = group === '(auth)';
    const inOnboarding = group === '(onboarding)';

    if (!isAuthenticated && !inAuth) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && !onboarding.completed && !inOnboarding) {
      router.replace('/(onboarding)');
    } else if (isAuthenticated && onboarding.completed && (inAuth || inOnboarding)) {
      router.replace('/(tabs)/workouts');
    }
  }, [isAuthenticated, loading, hydrated, onboarding.completed, segments, router]);

  if (loading || !hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return <>{children}</>;
}

function ThemedShell() {
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AuthGate>
        <RootStack />
      </AuthGate>
      <DevSyncPanel />
    </>
  );
}

export default function RootLayout() {
  const client = useMemo(() => new QueryClient(), []);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <LocaleProvider>
          <ThemeProvider>
            <AuthProvider>
              <AppStoreProvider>
                <StoreProvider>
                  <SupabaseSyncProvider>
                    <ThemedShell />
                  </SupabaseSyncProvider>
                </StoreProvider>
              </AppStoreProvider>
            </AuthProvider>
          </ThemeProvider>
        </LocaleProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
