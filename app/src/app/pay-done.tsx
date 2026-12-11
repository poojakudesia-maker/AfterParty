import { useLocalSearchParams } from 'expo-router';
import { Empty, Screen } from '@/components/ui';

/** Landing page for the payment popup in the browser build. Normally it closes itself straight away. */
export default function PayDone() {
  const { status } = useLocalSearchParams<{ status?: string }>();
  const ok = status === 'paid';
  return <Screen><Empty emoji={ok ? '🎉' : '↩️'} title={ok ? 'Payment done' : 'Payment not completed'} text="You can close this window and go back to AfterParty." /></Screen>;
}
