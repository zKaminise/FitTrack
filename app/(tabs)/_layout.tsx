import { Tabs } from 'expo-router';
import { Text as RNText, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { t } from '@/i18n';

/**
 * Bottom navigation — five primary areas (§4).
 * Order: Feed · Treinos · Clubes · Refeições · Perfil. Treinos is the initial tab.
 */
function TabIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <RNText style={{ fontSize: 22, opacity: focused ? 1 : 0.55 }}>{glyph}</RNText>
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const strings = t();
  return (
    <Tabs
      initialRouteName="workouts"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: strings.tabs.feed,
          tabBarIcon: ({ focused }) => <TabIcon glyph="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: strings.tabs.workouts,
          tabBarIcon: ({ focused }) => <TabIcon glyph="🏋️" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="clubs"
        options={{
          title: strings.tabs.clubs,
          tabBarIcon: ({ focused }) => <TabIcon glyph="👥" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="meals"
        options={{
          title: strings.tabs.meals,
          tabBarIcon: ({ focused }) => <TabIcon glyph="🍎" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: strings.tabs.profile,
          tabBarIcon: ({ focused }) => <TabIcon glyph="👤" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
