import { useInviteFonts } from '@/lib/fonts';
import { isWideWeb, PHONE_WIDTH } from '@/lib/frame';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Stack, useRouter, useSegments, useGlobalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/lib/app-state';
import { UploadProvider } from '@/lib/uploads';
import { registerForPush } from '@/lib/push';
import { OfflineBar, Toasts } from '@/components/ui';
import { PaywallSheet } from '@/components/paywall';
import { safeNext } from '@/lib/nav';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Screens anyone can open without an account. */
const PUBLIC = new Set(['welcome', 'login', 'forgot', 'join', 'index', 'pay-done', 'privacy', 'terms', 'delete-account']);

// In the browser, Razorpay's popup lands on /pay-done; this hands the result back to the page that opened it.
WebBrowser.maybeCompleteAuthSession();

function Gate() {
  const { ready, me, c, dark } = useApp();
  useInviteFonts();
  const segments = useSegments();
  const router = useRouter();
  const params = useGlobalSearchParams<{ next?: string }>();

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const first = segments[0] ?? 'index';
    if (!me && !PUBLIC.has(first)) router.replace('/welcome');
    // Signed in on the welcome or login screen: go where they were heading (an invite they signed up from), else Home.
    // Guests who RSVP'd with a phone number can still open login to make a full account.
    // When login has a `next`, the login screen sends them there itself.
    if (me && (first === 'welcome' || (first === 'login' && !me.is_guest && !safeNext(params.next)))) router.replace(safeNext(params.next) ?? '/home');
  }, [ready, me, segments, router, params.next]);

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
    <PhoneFrame>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <OfflineBar />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }} />
      <Toasts />
      <PaywallSheet />
    </PhoneFrame>
  );
}

/** On phones this is just a full-screen view. In a wide browser window it centres a phone-width column on a darker backdrop. */
function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { c, dark } = useApp(); const { width } = useWindowDimensions();
  if (!isWideWeb(width)) return <View style={{ flex: 1, backgroundColor: c.bg }}>{children}</View>;
  return <View style={{ flex: 1, backgroundColor: dark ? '#0A0418' : '#E6DCFA', alignItems: 'center' }}>
    <View style={{ flex: 1, width: PHONE_WIDTH, backgroundColor: c.bg, overflow: 'hidden', borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.line, boxShadow: '0 0 40px rgba(0,0,0,0.18)' }}>{children}</View>
  </View>;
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
