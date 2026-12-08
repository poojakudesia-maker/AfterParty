import { Redirect } from 'expo-router';
import { useApp } from '@/lib/app-state';

export default function Index() {
  const { me } = useApp();
  return <Redirect href={me ? '/home' : '/welcome'} />;
}
