import { Card, H1, H3, Header, Screen, Small, T } from '@/components/ui';

/** Public terms of use (photodump.in/terms). Linked from sign-up, Profile and the store listings. */
const SECTIONS: [string, string[]][] = [
  ['Using PhotoDump', [
    'PhotoDump lets you plan events, invite guests, collect RSVPs and share photos in a private album for each event. By creating an account or using the app as a guest, you agree to these terms and to our privacy policy.',
    'You need to be at least 13 to use PhotoDump. If you are under 18, use it with a parent\'s or guardian\'s permission.',
  ]],
  ['Your account', [
    'Give accurate details and keep your password to yourself. You are responsible for what happens under your account. Tell us at hello@photodump.in if you think someone else has used it.',
    'Guests who RSVP with a name and phone number can use the event they were invited to. Uploading photos needs a full account.',
  ]],
  ['Your photos and content', [
    'You keep ownership of the photos and text you upload. You give PhotoDump permission to store, resize and show them to the people in that event, and to build reels and recaps from them, only to run the app for you.',
    'Only upload photos you took or have the right to share. Respect the people in them: if someone asks you to remove a photo of them, please do.',
    'Hosts can remove guests and photos from their events. You can delete your own photos at any time.',
  ]],
  ['What is not allowed', [
    'Nudity or sexual content, content involving minors in any harmful way, harassment, hate, threats, graphic violence, or anything illegal.',
    'Spam, fake events, impersonating someone else, or using the app to collect people\'s details for other purposes.',
    'Trying to break, overload or get around the security of the app or its servers.',
    'We may remove content or suspend accounts that break these rules. Report a problem to hello@photodump.in.',
  ]],
  ['Plans and payments', [
    'PhotoDump is free to start. Paid plans, where offered, are described on the pricing screen before you pay. Payments on our website are processed by Razorpay. A paid plan applies to the event or period shown at purchase.',
    'If something goes wrong with a payment, email us within 7 days and we will sort it out, including a refund where the plan was not used.',
  ]],
  ['Gift and shopping links', [
    'Gift ideas may link to Amazon or other shops. Those are separate services with their own terms and prices. In future some links may earn us a small commission at no extra cost to you.',
  ]],
  ['The service', [
    'We work to keep PhotoDump running and your photos safe, with regular backups, but we cannot promise it will always be available or error-free. Keep your own copies of photos that matter to you; you can download them from the album.',
    'We may change or stop features. If we close the service, we will give you notice and time to download your photos.',
  ]],
  ['Ending your account', [
    'You can delete your account at any time in Profile or at photodump.in/delete-account. This removes your account and everything you uploaded.',
  ]],
  ['Liability', [
    'PhotoDump is provided as it is. To the extent the law allows, we are not responsible for indirect losses, or for content that other users upload. Nothing in these terms takes away your rights under Indian consumer law.',
  ]],
  ['Changes and law', [
    'If we change these terms we will update the date below and tell you in the app if the change is significant. These terms are governed by the laws of India.',
  ]],
];

export default function Terms() {
  return <>
    <Header title="Terms of use" />
    <Screen>
      <H1>PhotoDump terms of use</H1>
      <T muted>The rules for using PhotoDump, written to be read.</T>
      {SECTIONS.map(([h, ps]) => <Card key={h}><H3>{h}</H3>{ps.map((p, i) => <T key={i}>{p}</T>)}</Card>)}
      <Card><H3>Contact</H3><T>Questions or reports: hello@photodump.in</T></Card>
      <Small muted>Last updated 19 December 2026.</Small>
    </Screen>
  </>;
}
