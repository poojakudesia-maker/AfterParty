import { Text } from 'react-native';
import { Tabs } from 'expo-router/tabs';
import { useApp } from '@/lib/app-state';

const icon = (e: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.7 }}>{e}</Text>;

export default function TabsLayout() {
  const { c } = useApp();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: c.brand, tabBarInactiveTintColor: c.text2,
      tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, minHeight: 60 },
      tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
      sceneStyle: { backgroundColor: c.bg },
    }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="camera" options={{ title: 'Camera', tabBarIcon: icon('📷') }} />
      <Tabs.Screen name="albums" options={{ title: 'Album', tabBarIcon: icon('🖼️') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
