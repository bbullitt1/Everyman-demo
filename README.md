# Everyman (Expo + Replit)

Voice-first demo for the "Everyman" vibe. Records speech -> transcribes with Whisper -> replies in Everyman tone -> speaks back.

## Run on Replit (iPad-only friendly)

1. Create a new Repl -> **Import from ZIP** -> upload this zip.
2. Open the **Shell** tab in Replit.
3. Set your OpenAI key in Replit Secrets:
   - Left sidebar -> **Secrets** -> New Secret
   - Key: `EXPO_PUBLIC_OPENAI_API_KEY`
   - Value: `sk-...`
4. In the Shell, run:
   ```bash
   npm install
   npm run start
   ```
5. Wait for Expo dev server to boot. You should see a **QR code** URL (tunnel).
6. On your **iPhone**, install **Expo Go** from the App Store.
7. Open Expo Go -> Scan the QR -> App loads. Tap **Tap to Speak** to record.

## Notes
- This demo uses a public env var for speed; production should proxy the key.
- On first microphone use, grant mic permission in Expo Go.
