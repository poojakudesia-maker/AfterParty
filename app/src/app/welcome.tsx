import { useRef, useState } from 'react';
import { FlatList, Image, Text, View } from 'react-native';
import { useFrame } from '@/lib/frame';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/lib/app-state';
import { Button, H1, T } from '@/components/ui';

const CARDS = [
  { emoji: '💌', title: 'Plan it, invite everyone', text: 'Make an event, pick an invite design and share it on WhatsApp in one tap.' },
  { emoji: '📸', title: 'Every photo, one album', text: 'Guests scan a QR or open the link and their photos land in a shared album.' },
  { emoji: '✨', title: 'Reveal it together', text: 'Lock the album until the morning after, then open it with a countdown and confetti.' },
];

export default function Welcome() {
  const c = useColors(); const router = useRouter(); const ins = useSafeAreaInsets();
  const { width } = useFrame();
  const w = width;
  const [i, setI] = useState(0);
  const list = useRef<FlatList>(null);
  const last = i === CARDS.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 16, alignItems: 'center' }}>
      <View style={{ width: w, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={require('../../assets/images/logo-192.png')} style={{ width: 40, height: 40 }} accessibilityIgnoresInvertColors />
          <Text style={{ fontSize: 22, fontWeight: '900', color: c.text }}>photo<Text style={{ color: c.brand }}>dump</Text></Text>
        </View>
        {!last ? <Button kind="ghost" small title="Skip" onPress={() => router.push('/login')} /> : <View />}
      </View>
      <FlatList ref={list} data={CARDS} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: w, flexGrow: 0, flex: 1 }}
        onMomentumScrollEnd={e => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
        keyExtractor={x => x.title}
        renderItem={({ item }) => <View style={{ width: w, padding: 28, justifyContent: 'center', gap: 14 }}>
          <View style={{ alignSelf: 'center', width: 180, height: 180, borderRadius: 90, backgroundColor: c.brandSoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 84 }}>{item.emoji}</Text></View>
          <H1 center>{item.title}</H1>
          <T muted center>{item.text}</T>
        </View>} />
      <View accessibilityLabel={`Card ${i + 1} of ${CARDS.length}`} style={{ flexDirection: 'row', gap: 6, marginBottom: 20 }}>
        {CARDS.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? c.brand : c.line }} />)}
      </View>
      <View style={{ width: w, paddingHorizontal: 20, gap: 8 }}>
        <Button title={last ? 'Get started' : 'Next'} onPress={() => last ? router.push({ pathname: '/login', params: { mode: 'register' } }) : list.current?.scrollToIndex({ index: i + 1 })} />
        <Button kind="ghost" title="I already have an account" onPress={() => router.push('/login')} />
      </View>
    </View>
  );
}
