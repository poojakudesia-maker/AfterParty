import { Card, H1, H3, Header, Screen, Small, T } from '@/components/ui';

/** Public privacy policy (photodump.in/privacy). The Play Store and App Store listings link here. */
const SECTIONS: [string, string[]][] = [
  ['What we collect', [
    'Account details: your name, email address and password (stored scrambled, never readable). Guests who RSVP without an account give their name and phone number.',
    'Event details hosts enter: event name, date, venue, plans, to-dos, gift lists, and the guest list (names with phone numbers or emails).',
    'Photos and videos you upload to an event album, with any reactions and favourites.',
    'Your RSVPs and which events you have joined.',
    'A notification token for your phone, if you allow notifications.',
    'Payment records: the order number and amount. Card, UPI and bank details go straight to Razorpay and never reach us.',
  ]],
  ['Contacts', [
    'If you invite guests from your phone\'s contacts, only the contacts you pick are sent to us, to add them to your guest list. We never read or upload your whole address book.',
  ]],
  ['How we use it', [
    'To run the app: show events, send invites, collect RSVPs, build the shared album, reels and recaps, and send reminders and notifications you have switched on.',
    'We don\'t sell your data, show ads, or share your information with advertisers.',
  ]],
  ['Who can see your photos', [
    'Albums are private to the event. Only the host and guests who joined can see them, and photos marked "only me" are visible to you alone. If the host sets a reveal time, guests see the album after it.',
    'Photo files sit in private storage and are only shown through short-lived links to people allowed to see them.',
  ]],
  ['Services we use', [
    'Razorpay processes payments. Expo\'s push service delivers notifications to phones. Our hosting provider stores the app\'s data. If you tap an Amazon link for gift ideas, you are on Amazon\'s site and their privacy policy applies.',
  ]],
  ['How long we keep it', [
    'We keep your data while your account is open. Event albums stay until the host deletes the event or their account, or until the album period of their plan ends.',
    'Nightly backups are deleted after 14 days; weekly photo backups after 5 weeks.',
  ]],
  ['Your choices', [
    'Download a copy of your data: Profile → Export my data.',
    'Delete your account and everything you uploaded: Profile → Delete account, in the app or at photodump.in/delete-account. You can also email us and we will do it for you within 30 days.',
    'Switch notifications on or off in Profile.',
  ]],
  ['Children', [
    'PhotoDump is not meant for children under 13, and we don\'t knowingly collect their information. If you think a child has given us information, email us and we will delete it.',
  ]],
  ['Changes', [
    'If we change this policy we will update the date below, and tell you in the app if the change is significant.',
  ]],
];

export default function Privacy() {
  return <>
    <Header title="Privacy policy" />
    <Screen>
      <H1>PhotoDump privacy policy</H1>
      <T muted>PhotoDump helps people plan parties and share the photos afterwards. This page explains what information the app collects and what we do with it.</T>
      {SECTIONS.map(([h, ps]) => <Card key={h}><H3>{h}</H3>{ps.map((p, i) => <T key={i}>{p}</T>)}</Card>)}
      <Card><H3>Contact</H3><T>Questions or requests: hello@photodump.in</T></Card>
      <Small muted>Last updated 19 December 2026.</Small>
    </Screen>
  </>;
}
