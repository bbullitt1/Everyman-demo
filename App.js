import React, { useState } from "react";
import { View, Text, Pressable, ActivityIndicator, TextInput, SafeAreaView } from "react-native";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";

// IMPORTANT: In Replit, set a Secret named EXPO_PUBLIC_OPENAI_API_KEY with your key value.
const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

export default function App() {
  const [status, setStatus] = useState("Tap to speak");
  const [recording, setRecording] = useState(null);
  const [lastUserText, setLastUserText] = useState("");
  const [assistantText, setAssistantText] = useState("");
  const [busy, setBusy] = useState(false);
  const [manualInput, setManualInput] = useState("");

  // --- Vibe / tone system prompt ---
  const SYSTEM_PROMPT = `You are "Everyman" — a voice-first, approachable, guy-to-guy mental fitness buddy.
Tone: calm, concise, supportive, practical. Avoid therapy jargon; talk like a solid friend.
Style: short paragraphs, 1 actionable suggestion, and end with a gentle check-in question.
If user seems stressed, start with one grounding breath cue before advice.`;

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (perm.status !== "granted") {
        setStatus("Mic permission needed");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      setRecording(rec);
      setStatus("Listening… tap again to stop");
    } catch (e) {
      setStatus("Could not start recording");
    }
  };

  const stopRecording = async () => {
    let uri = null;
    try {
      await recording.stopAndUnloadAsync();
      uri = recording.getURI();
    } catch {}
    setRecording(null);
    if (!uri) { setStatus("Tap to speak"); return; }

    setStatus("Transcribing…");
    const text = await transcribeWithWhisper(uri);
    if (text) {
      setLastUserText(text);
      setStatus("Thinking…");
      const reply = await getEverymanReply(text);
      if (reply) {
        setAssistantText(reply);
        speak(reply);
      }
    }
    setStatus("Tap to speak");
  };

  const handleMicPress = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!recording) {
        await startRecording();
      } else {
        await stopRecording();
      }
    } finally {
      setBusy(false);
    }
  };

  const speak = (text) => {
    Speech.speak(text, { rate: 0.98, pitch: 1.0 });
  };

  const transcribeWithWhisper = async (fileUri) => {
    if (!OPENAI_API_KEY) {
      return "Missing API key. Add EXPO_PUBLIC_OPENAI_API_KEY in Replit Secrets.";
    }
    try {
      const fileResp = await fetch(fileUri);
      const blob = await fileResp.blob(); // e.g., m4a on iOS
      const formData = new FormData();
      formData.append("file", blob, "audio.m4a");
      formData.append("model", "whisper-1");
      formData.append("temperature", "0");

      const resp = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
        body: formData
      });
      if (!resp.ok) {
        const err = await resp.text();
        console.warn("Transcription error:", err);
        return null;
      }
      const data = await resp.json();
      return data.text?.trim() ?? "";
    } catch (e) {
      console.warn(e);
      return null;
    }
  };

  const getEverymanReply = async (userText) => {
    if (!OPENAI_API_KEY) {
      return "Missing API key. Add EXPO_PUBLIC_OPENAI_API_KEY in Replit Secrets.";
    }
    try {
      const body = {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userText }
        ],
        temperature: 0.7,
        max_tokens: 300
      };

      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify(body)
      });

      if (!resp.ok) {
        const err = await resp.text();
        console.warn("LLM error:", err);
        return "I hit a snag. Mind trying that once more?";
      }

      const data = await resp.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "I’m here. Tell me a bit more.";
      return text;
    } catch (e) {
      console.warn(e);
      return "Network issue — can we try again?";
    }
  };

  const handleManualSend = async () => {
    if (!manualInput.trim()) return;
    setBusy(true);
    setLastUserText(manualInput.trim());
    setStatus("Thinking…");
    try {
      const reply = await getEverymanReply(manualInput.trim());
      setAssistantText(reply);
      speak(reply);
      setManualInput("");
    } finally {
      setStatus("Tap to speak");
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0D0D0D" }}>
      <View style={{ flex: 1, padding: 20, gap: 14 }}>
        <Text style={{ color: "#CDCDCD", fontSize: 28, fontWeight: "700" }}>
          Everyman
        </Text>
        <Text style={{ color: "#8A8A8A", fontSize: 14 }}>
          A voice-first mental fitness buddy.
        </Text>

        <View style={{ backgroundColor: "#1A1A1A", borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={{ color: "#A9A9A9", fontSize: 12 }}>You</Text>
          <Text style={{ color: "#EDEDED", fontSize: 16, lineHeight: 22 }}>
            {lastUserText || "—"}
          </Text>
        </View>

        <View style={{ backgroundColor: "#1A1A1A", borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={{ color: "#A9A9A9", fontSize: 12 }}>Everyman</Text>
          <Text style={{ color: "#EDEDED", fontSize: 16, lineHeight: 22 }}>
            {assistantText || "Hey man, glad you showed up. What’s on your mind today?"}
          </Text>
        </View>

        <Pressable
          onPress={handleMicPress}
          style={({ pressed }) => ({
            marginTop: 8,
            alignSelf: "center",
            width: 140,
            height: 140,
            borderRadius: 100,
            backgroundColor: recording ? "#1F9D55" : pressed ? "#333" : "#222",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#444",
            shadowColor: "#000",
            shadowOpacity: 0.35,
            shadowRadius: 10
          })}
        >
          {busy ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={{ color: "#FFF", fontSize: 18, fontWeight: "700" }}>
              {recording ? "Stop" : "Tap to Speak"}
            </Text>
          )}
        </Pressable>

        <Text style={{ color: "#7C7C7C", textAlign: "center", marginTop: 8 }}>
          {status}
        </Text>

        <View style={{ marginTop: 18, gap: 8 }}>
          <Text style={{ color: "#8A8A8A" }}>Or type to test:</Text>
          <View style={{ backgroundColor: "#1A1A1A", borderRadius: 12, padding: 12 }}>
            <TextInput
              placeholder="Type a message"
              placeholderTextColor="#666"
              value={manualInput}
              onChangeText={setManualInput}
              style={{ color: "#EEE", fontSize: 16 }}
              onSubmitEditing={handleManualSend}
              returnKeyType="send"
            />
          </View>
          <Pressable
            onPress={handleManualSend}
            style={{ backgroundColor: "#2D2D2D", padding: 12, borderRadius: 10, alignItems: "center" }}
          >
            <Text style={{ color: "#FFF", fontWeight: "700" }}>Send</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }} />
        <Text style={{ color: "#3F3F3F", fontSize: 12, textAlign: "center", marginBottom: 8 }}>
          Demo build — not for clinical use.
        </Text>
      </View>
    </SafeAreaView>
  );
}
