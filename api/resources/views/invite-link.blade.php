<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ $e ? ($e->invite_title ?? $e->name) : 'Invite not found' }} · PhotoDump</title>
@if($e)<meta property="og:title" content="{{ $e->invite_title ?? $e->name }} 🎉"><meta property="og:description" content="{{ $e->starts_at->timezone('Asia/Kolkata')->format('D, j M · g:i A') }}@if($e->venue_name) · {{ $e->venue_name }}@endif. RSVP and add your photos to the shared album.">@endif
<style>body{margin:0;font-family:system-ui,sans-serif;background:#110C1A;color:#F7F1FF;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}a{display:block;min-height:50px;line-height:50px;border-radius:999px;background:#B27CFF;color:#14061F;font-weight:700;text-decoration:none;margin-top:16px}a.alt{background:transparent;border:2px solid #FFC93C;color:#FFC93C}p{color:#D6CAE6}</style>
</head>
<body><div style="max-width:360px;width:100%">
@if($e)
  <div style="font-size:52px">{{ $e->cover['emoji'] ?? '🎉' }}</div>
  <h1>{{ $e->invite_title ?? $e->name }}</h1>
  <p>{{ $e->starts_at->timezone('Asia/Kolkata')->format('D, j M · g:i A') }}@if($e->venue_name) · {{ $e->venue_name }}@endif</p>
  @if($web)<a href="{{ $web }}">Open the invite</a>@endif
  @if($native)<a href="{{ $deep }}" class="{{ $web ? 'alt' : '' }}">Open in the app</a>@endif
  @if($web)
  <p style="font-size:13px;margin-top:20px">Opening the invite…</p>
  {{-- Link previews (WhatsApp etc.) read the tags above and don't run this; people go straight on. --}}
  <script>setTimeout(function(){ location.replace(@json($web)); }, 150);</script>
  @elseif($native)
  <script>if (/Android|iPhone|iPad/i.test(navigator.userAgent)) setTimeout(function(){ location.href = @json($deep); }, 300);</script>
  @endif
@else
  <div style="font-size:52px">🔍</div><h1>We couldn't find this event</h1><p>The link may be wrong. Ask the host to send it again.</p>
@endif
</div></body></html>
