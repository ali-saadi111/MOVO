import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useTheme } from '@/theme';
import { TabGroupContext } from '@/ui/nav';

export const unstable_settings = {
  '(home)': { initialRouteName: 'home' },
  '(map)': { initialRouteName: 'index' },
  '(shop)': { initialRouteName: 'shop' },
  '(care)': { initialRouteName: 'care' },
  '(community)': { initialRouteName: 'community' },
  '(profile)': { initialRouteName: 'profile' },
};

/** One native stack per tab, shared routes (place, product, event…) in each. */
export default function TabStack({ segment }: { segment: string }) {
  const t = useTheme();
  const web = Platform.OS === 'web';
  return (
    <TabGroupContext.Provider value={segment}>
      <Stack
        screenOptions={{
          headerShown: !web,
          headerTintColor: t.colors.tint,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: web ? 'transparent' : t.colors.bgPrimary },
          // On web a pushed page slides over the one before it, which has to stay visible until it lands (ui/Screen.web.tsx).
          ...(web && !t.reduceMotion ? { presentation: 'transparentModal' as const } : null),
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
      </Stack>
    </TabGroupContext.Provider>
  );
}
