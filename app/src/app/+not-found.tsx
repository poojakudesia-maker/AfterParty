import { useRouter } from 'expo-router';
import { Button, Empty, Screen } from '@/components/ui';

export default function NotFound() {
  const router = useRouter();
  return <Screen><Empty emoji="🧭" title="This page wandered off" text="The link might be old, or the event was deleted." action={<Button title="Go home" onPress={() => router.replace('/home')} />} /></Screen>;
}
