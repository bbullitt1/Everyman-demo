# Story Quest — Kids Choose-Your-Own-Adventure

An AI-powered choose-your-own-adventure app for kids (ages 6–10), built with Expo + React Native and Claude AI. Each adventure is dynamically generated and read aloud.

## Features

- **4 adventure themes** — Space Explorer, Forest Quest, Ocean Dive, Castle Mystery
- **AI storytelling** — Claude generates each story segment on the fly based on the child's choices
- **Read-aloud** — every story segment is spoken automatically via device TTS
- **Kid-safe** — Claude is prompted to keep all content positive and age-appropriate
- **Tap-to-mute** — 🔇 button stops speech at any time

## Run on Replit (iPad/iPhone friendly)

1. Create a new Repl → **Import from ZIP** → upload this zip.
2. Open the **Shell** tab in Replit.
3. Set your Anthropic API key in Replit Secrets:
   - Left sidebar → **Secrets** → New Secret
   - Key: `EXPO_PUBLIC_ANTHROPIC_API_KEY`
   - Value: `sk-ant-...`
4. In the Shell, run:
   ```bash
   npm install
   npm run start
   ```
5. Wait for the Expo dev server to boot and show a QR code.
6. On your **iPhone/iPad**, install **Expo Go** from the App Store.
7. Open Expo Go → Scan QR → App loads.
8. Tap a theme card to begin the adventure!

## Project Structure

```
App.js          — main app (welcome screen + adventure screen)
app.json        — Expo config
package.json    — dependencies
```

## Notes

- Uses `claude-haiku-4-5-20251001` for fast, affordable story generation (~$0.001 per turn).
- API key is exposed in the client for demo purposes only; proxy it server-side before going to production.
- No external dependencies beyond the existing Expo packages (`expo-speech` handles TTS).
