import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/lib/app-state';
import { UploadProvider } from '@/lib/uploads';
import { registerForPush } from '@/lib/push';
import { OfflineBar, Toasts } from '@/components/ui';
import { PaywallSheet } from '@/components/paywall';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Screens anyone can open without an account. */
const PUBLIC = new Set(['welcome', 'login', 'forgot', 'join', 'index', 'pay-done']);

// In the browser, Razorpay's popup lands on /pay-done; this hands the result back to the page that opened it.
WebBrowser.maybeCompleteAuthSession();

function Gate() {
  const { ready, me, c, dark } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const first = segments[0] ?? 'index';
    if (!me && !PUBLIC.has(first)) router.replace('/welcome');
    if (me && (first === 'welcome' || first === 'login')) router.replace('/home');
  }, [ready, me, segments, router]);

  useEffect(() => { if (me) registerForPush(); }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tapping a push opens the event it's about.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(r => {
      const d = r.notification.request.content.data as { event_id?: number; screen?: string };
      if (d?.event_id) router.push({ pathname: '/event/[id]', params: { id: String(d.event_id), tab: d.screen ?? 'overview' } });
    });
    return () => sub.remove();
  }, [router]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }} />
      <OfflineBar />
      <Toasts />
      <PaywallSheet />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <UploadProvider>
          <Gate />
        </UploadProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
