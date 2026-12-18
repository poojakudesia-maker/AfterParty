import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, H2, Header, Screen, Small, T } from './ui';

/** Shown to guests who RSVP'd with just a name and number when they try something that needs an account. */
export function AccountNeeded({ title, why, next }: { title: string; why: string; next: string }) {
  const router = useRouter();
  return <>
    <Header title={title} />
    <Screen footer={<>
      <Button title="Create a free account" onPress={() => router.push({ pathname: '/login', params: { mode: 'register', next } })} />
      <Button kind="ghost" title="I already have an account" onPress={() => router.push({ pathname: '/login', params: { mode: 'login', next } })} />
    </>}>
      <Card style={{ alignItems: 'center', gap: 10 }}>
        <Text style={{ fontSize: 44 }}>🔐</Text>
        <H2>One quick step</H2>
        <T center>{why}</T>
        <Small muted center>Your RSVP stays as it is. It takes about 20 seconds.</Small>
      </Card>
    </Screen>
  </>;
}
