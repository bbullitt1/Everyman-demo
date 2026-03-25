import React, { useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
} from "react-native";
import * as Speech from "expo-speech";

// Set EXPO_PUBLIC_ANTHROPIC_API_KEY in Replit Secrets
const ANTHROPIC_API_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;

const THEMES = [
  { id: "space",  emoji: "🚀", label: "Space Explorer",  bg: "#050520", accent: "#6C63FF", card: "#0e0e38" },
  { id: "forest", emoji: "🌲", label: "Forest Quest",    bg: "#040e06", accent: "#2ECC71", card: "#0b2210" },
  { id: "ocean",  emoji: "🌊", label: "Ocean Dive",      bg: "#020d1a", accent: "#3498DB", card: "#061a2e" },
  { id: "castle", emoji: "🏰", label: "Castle Mystery",  bg: "#0d0418", accent: "#A855F7", card: "#1a0829" },
];

const SYSTEM_PROMPT = `You are a warm, imaginative storyteller for children ages 6–10.
Create an exciting, safe, age-appropriate choose-your-own-adventure story.

FORMAT RULES — follow exactly every time:
1. Write 3–4 vivid, fun sentences for the story segment.
2. Add one blank line, then list exactly 3 choices, each on its own line:
   1. [choice text]
   2. [choice text]
   3. [choice text]
3. After the player has made 5–7 choices, write a satisfying one-paragraph ending,
   then on its own line write exactly: [THE END]
4. Never include violence, scary monsters, or anything inappropriate for young children.
5. Be enthusiastic, playful, and encouraging.`;

export default function App() {
  const [screen, setScreen] = useState("welcome"); // welcome | adventure | end
  const [theme, setTheme] = useState(THEMES[0]);
  const [history, setHistory] = useState([]);
  const [storySegments, setStorySegments] = useState([]);
  const [choices, setChoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // ── Start a new adventure ──────────────────────────────────────────────────
  const startAdventure = async (selectedTheme) => {
    Speech.stop();
    setTheme(selectedTheme);
    setHistory([]);
    setStorySegments([]);
    setChoices([]);
    setScreen("adventure");
    setLoading(true);

    const openingMsg = {
      role: "user",
      content: `Start a ${selectedTheme.label} adventure! Introduce the hero and set up the first exciting moment.`,
    };
    await fetchNext([openingMsg], selectedTheme);
  };

  // ── Player picks a choice ──────────────────────────────────────────────────
  const makeChoice = async (choice) => {
    setLoading(true);
    const choiceMsg = { role: "user", content: `I choose: ${choice}` };
    const newHistory = [...history, choiceMsg];
    setHistory(newHistory);
    await fetchNext(newHistory, theme);
  };

  // ── Call Claude ────────────────────────────────────────────────────────────
  const fetchNext = async (messages, currentTheme) => {
    if (!ANTHROPIC_API_KEY) {
      appendSegment("⚠️ Add EXPO_PUBLIC_ANTHROPIC_API_KEY in Replit Secrets to play the adventure!");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 500,
          system: SYSTEM_PROMPT,
          messages,
        }),
      });

      const data = await res.json();
      const rawText = data.content?.[0]?.text?.trim() ?? "";
      handleResponse(rawText, messages);
    } catch (e) {
      console.warn(e);
      appendSegment("Hmm, something went sideways. Tap a choice to try again!");
      setLoading(false);
    }
  };

  // ── Parse Claude's response ────────────────────────────────────────────────
  const handleResponse = (rawText, messages) => {
    const isEnd = rawText.includes("[THE END]");

    // Story text = everything before the numbered choices (or before [THE END])
    const choiceLineIdx = rawText.search(/\n\s*1\./);
    const storyText =
      choiceLineIdx > -1
        ? rawText.substring(0, choiceLineIdx).trim()
        : rawText.replace("[THE END]", "").trim();

    // Add assistant turn to history
    setHistory([...messages, { role: "assistant", content: rawText }]);

    appendSegment(storyText);

    if (isEnd) {
      setChoices([]);
      setScreen("end");
    } else {
      const matched = [...rawText.matchAll(/\d\.\s+(.+)/g)].map((m) => m[1].trim());
      setChoices(matched.length > 0 ? matched : ["Continue the adventure…"]);
    }

    setLoading(false);
    Speech.speak(storyText, { rate: 0.88, pitch: 1.05 });
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  };

  const appendSegment = (text) => {
    setStorySegments((prev) => [...prev, text]);
  };

  const handleHome = () => {
    Speech.stop();
    setScreen("welcome");
    setHistory([]);
    setStorySegments([]);
    setChoices([]);
  };

  // ── Welcome screen ─────────────────────────────────────────────────────────
  if (screen === "welcome") {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: "#080818" }]}>
        <View style={s.welcomeWrap}>
          <Text style={s.welcomeTitle}>✨ Story Quest ✨</Text>
          <Text style={s.welcomeSub}>Choose your adventure!</Text>
          <View style={s.grid}>
            {THEMES.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => startAdventure(t)}
                style={({ pressed }) => [
                  s.themeCard,
                  { backgroundColor: t.card, borderColor: t.accent, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={s.themeEmoji}>{t.emoji}</Text>
                <Text style={[s.themeLabel, { color: t.accent }]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.tagline}>Powered by Claude AI · Read aloud included 🔊</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Adventure / End screen ─────────────────────────────────────────────────
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.bg }]}>
      {/* Header */}
      <View style={s.header}>
        <Pressable onPress={handleHome} hitSlop={10}>
          <Text style={s.headerBack}>← Home</Text>
        </Pressable>
        <Text style={s.headerTitle}>{theme.emoji} {theme.label}</Text>
        <Pressable onPress={() => Speech.stop()} hitSlop={10}>
          <Text style={s.headerMute}>🔇</Text>
        </Pressable>
      </View>

      {/* Story scroll */}
      <ScrollView
        ref={scrollRef}
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {screen === "end" && (
          <Text style={s.endBanner}>🎉 The End! 🎉</Text>
        )}

        {storySegments.map((seg, i) => (
          <View key={i} style={[s.storyCard, { backgroundColor: theme.card }]}>
            <Text style={s.storyText}>{seg}</Text>
          </View>
        ))}

        {loading && (
          <View style={[s.storyCard, { backgroundColor: theme.card, alignItems: "center", gap: 12 }]}>
            <ActivityIndicator color={theme.accent} size="large" />
            <Text style={[s.spinnerLabel, { color: theme.accent }]}>The story unfolds…</Text>
          </View>
        )}
      </ScrollView>

      {/* Choices */}
      {!loading && choices.length > 0 && (
        <View style={s.choicesSection}>
          <Text style={s.choicesHeading}>What do you do?</Text>
          {choices.map((c, i) => (
            <Pressable
              key={i}
              onPress={() => makeChoice(c)}
              style={({ pressed }) => [
                s.choiceBtn,
                {
                  backgroundColor: pressed ? theme.accent : theme.card,
                  borderColor: theme.accent,
                },
              ]}
            >
              <Text style={s.choiceBtnText}>{c}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Play again */}
      {screen === "end" && !loading && (
        <View style={s.choicesSection}>
          <Pressable
            onPress={handleHome}
            style={[s.choiceBtn, { backgroundColor: theme.accent, borderColor: theme.accent }]}
          >
            <Text style={s.choiceBtnText}>🔄 Play Again!</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1 },

  // Welcome
  welcomeWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 },
  welcomeTitle: { fontSize: 36, fontWeight: "900", color: "#FFD700", textAlign: "center", letterSpacing: 0.5 },
  welcomeSub: { fontSize: 18, color: "#CCCCCC" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14, justifyContent: "center", marginTop: 8 },
  themeCard: {
    width: 152, height: 122, borderRadius: 20, borderWidth: 2,
    alignItems: "center", justifyContent: "center", gap: 8,
  },
  themeEmoji: { fontSize: 38 },
  themeLabel: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  tagline: { color: "#555", fontSize: 12, marginTop: 12 },

  // Header
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)",
  },
  headerBack: { color: "#999", fontSize: 14 },
  headerTitle: { color: "#FFF", fontSize: 15, fontWeight: "700" },
  headerMute: { fontSize: 20 },

  // Story
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 20 },
  endBanner: { fontSize: 26, fontWeight: "900", color: "#FFD700", textAlign: "center", marginBottom: 4 },
  storyCard: { borderRadius: 16, padding: 16 },
  storyText: { color: "#F0F0F0", fontSize: 17, lineHeight: 27 },
  spinnerLabel: { fontSize: 13 },

  // Choices
  choicesSection: {
    padding: 14, gap: 10,
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.07)",
  },
  choicesHeading: { color: "#AAAAAA", fontSize: 13, fontWeight: "600", marginBottom: 2 },
  choiceBtn: {
    padding: 14, borderRadius: 14, borderWidth: 1.5, alignItems: "center",
  },
  choiceBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", textAlign: "center" },
});
