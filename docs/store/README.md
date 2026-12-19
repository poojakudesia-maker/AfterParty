# Play Store graphics

| File | Where it goes | Spec |
| --- | --- | --- |
| `play-icon-512.png` | Play Console → Main store listing → App icon | 512×512, 32-bit PNG, full square (Google rounds the corners), under 1 MB |
| `feature-graphic-1024x500.png` | Play Console → Main store listing → Feature graphic | 1024×500, 24-bit PNG, no transparency |

The app's own icons live in `app/assets/images` and are built into the app by EAS:

| File | Used for |
| --- | --- |
| `icon.png` | Main app icon, 1024×1024, no transparency |
| `android-icon-foreground.png` + `android-icon-background.png` | Android adaptive icon (108dp layers; the artwork sits inside the 66dp safe circle) |
| `android-icon-monochrome.png` | Android 13+ themed icon |
| `splash-icon.png` | Splash screen (light and dark backgrounds are set in `app.json`) |
| `favicon.png` | Web app tab icon |

Everything is made from `docs/brand/photodump-logo-source.png`:

    python3 -I docs/store/make_icons.py docs/brand/photodump-logo-source.png /tmp/icons path/to/Poppins_800ExtraBold.ttf

You still need phone screenshots for the listing (2 to 8, at least 320px on the short side, 16:9 or 9:16).
