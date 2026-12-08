import { Text, View } from 'react-native';
import { useApp } from '@/lib/app-state';
import { money } from '@/lib/format';
import { Button, Card, H1, H2, Header, Row, Screen, Small, Sticker, T, XS } from '@/components/ui';

export default function Pricing() {
  const { catalog, openPaywall, toast, c } = useApp();
  return <><Header title="Pricing" />
    <Screen>
      <H1>Free to start. Pay per event.</H1>
      <T muted>Every event starts free: 50 guests, 30 photos per guest, reels with a small watermark.</T>
      {(catalog?.plans ?? []).map(p => <Card key={p.id} style={p.popular ? { borderColor: c.brand, borderWidth: 2 } : undefined}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row><Text style={{ fontSize: 26 }}>{p.emoji}</Text><H2>{p.name}</H2></Row>
          {p.popular ? <Sticker tilt label="Most picked" /> : null}
        </Row>
        <View><T style={{ fontSize: 26, fontWeight: '900' }}>{money(p.price)}</T><XS muted>{p.per}</XS></View>
        {p.features.map(f => <Small key={f} muted>✓ {f}</Small>)}
        <Button small title={p.id === 'planner' ? 'Get Planner Pro' : 'Buy from an event'} kind={p.id === 'planner' ? 'primary' : 'secondary'}
          onPress={() => (p.id === 'planner' ? openPaywall({ reason: 'planner' }) : toast('Open one of your events and tap Upgrade to buy a pass for it.'))} />
      </Card>)}
    </Screen></>;
}
