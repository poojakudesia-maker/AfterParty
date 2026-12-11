<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ $e ? $e->name : 'Invite not found' }} · AfterParty</title>
@if($e)<meta property="og:title" content="{{ $e->invite_title ?? $e->name }}"><meta property="og:description" content="You're invited! RSVP and add your photos to the shared album.">@endif
<style>body{margin:0;font-family:system-ui,sans-serif;background:#14100D;color:#FFF3EA;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}a{display:block;min-height:50px;line-height:50px;border-radius:999px;background:#FF6B3D;color:#1A0B05;font-weight:700;text-decoration:none;margin-top:16px}p{color:#D9C6B8}</style>
</head>
<body><div style="max-width:360px;width:100%">
@if($e)
  <div style="font-size:52px">{{ $e->cover['emoji'] ?? '🎉' }}</div>
  <h1>{{ $e->name }}</h1>
  <p>{{ $e->starts_at->timezone('Asia/Kolkata')->format('D, j M · g:i A') }}@if($e->venue_name) · {{ $e->venue_name }}@endif</p>
  <a href="{{ $deep }}">Open in AfterParty</a>
  @if($web)<a href="{{ $web }}" style="background:transparent;border:2px solid #FF6B3D;color:#FF6B3D">Continue in your browser</a>@endif
  <p style="font-size:13px;margin-top:20px">Don't have the app? @if($web)Use it in your browser, or install @else Install @endif AfterParty and open this link again.</p>
  <script>if (/Android|iPhone|iPad/i.test(navigator.userAgent)) setTimeout(function(){ location.href = @json($deep); }, 300);</script>
@else
  <div style="font-size:52px">🔍</div><h1>We couldn't find this event</h1><p>The link may be wrong. Ask the host to send it again.</p>
@endif
</div></body></html>
