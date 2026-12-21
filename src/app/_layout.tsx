
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { AnimatedSplashOverlay } from '@/components/animated-icon';

export const unstable_settings = {
  initialRouteName: '(auth)/login',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false }}>
        {/* Halaman Login dan Register */}
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/register" />

        {/* Halaman utama dengan Bottom Navigation */}
        <Stack.Screen name="(tabs)" />

        {/* Halaman Detail Event */}
        <Stack.Screen name="event/[id]" />

        {/* Halaman Edit Event */}
        <Stack.Screen name="event/edit/[id]" />
      </Stack>
    </ThemeProvider>
  );
}
