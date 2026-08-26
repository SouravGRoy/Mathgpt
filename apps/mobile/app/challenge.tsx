import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { getTodaysChallenge, submitChallengeAnswer, type DailyChallenge } from "../lib/api";

export default function ChallengeScreen() {
  const router = useRouter();
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; xpAwarded: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getTodaysChallenge();
        if (mounted) setChallenge(data);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Failed to load challenge");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await submitChallengeAnswer(answer.trim());
      setResult({ correct: response.correct, xpAwarded: response.xpAwarded });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit answer");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-xl items-center justify-center mr-2" activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color="#f4f7fb" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-text-primary text-[18px] font-grotesk-semibold">Daily challenge</Text>
          <Text className="text-text-secondary text-[12px] font-grotesk">Solve today’s problem for XP</Text>
        </View>
        <View className="px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30">
          <Text className="text-accent text-[12px] font-grotesk-semibold">50 XP</Text>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#EF9F27" />
          <Text className="text-text-secondary font-grotesk mt-3">Loading challenge...</Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="alert-circle-outline" size={42} color="#EF9F27" />
          <Text className="text-text-primary font-grotesk-semibold mt-3 text-center">Could not load challenge</Text>
          <Text className="text-text-secondary font-grotesk text-center mt-2">{error}</Text>
        </View>
      ) : challenge ? (
        <View className="flex-1 px-4 pt-5">
          <View className="rounded-3xl border border-border bg-surface-strong p-5">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-text-secondary text-[12px] font-grotesk-semibold">Today’s prompt</Text>
              <Text className="text-text-muted text-[11px] font-grotesk">{challenge.date}</Text>
            </View>
            <Text className="text-text-primary text-[18px] font-grotesk-semibold leading-7">{challenge.question}</Text>
            <Text className="text-text-muted text-[12px] font-grotesk mt-3">Type your final answer below. You can use plain text or LaTeX.</Text>
          </View>

          <View className="mt-4 rounded-3xl border border-border bg-surface-strong p-4">
            <TextInput
              value={answer}
              onChangeText={setAnswer}
              placeholder="Enter your answer"
              placeholderTextColor="#8894a7"
              className="text-text-primary text-[15px] font-grotesk py-2"
            />
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              className="mt-3 rounded-2xl bg-accent px-4 py-3 items-center"
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text className="text-white font-grotesk-semibold">Submit answer</Text>
              )}
            </TouchableOpacity>
          </View>

          {result ? (
            <View className={`mt-4 rounded-3xl border p-4 ${result.correct ? "border-success/40 bg-success/10" : "border-warning/40 bg-warning/10"}`}>
              <Text className={`font-grotesk-semibold ${result.correct ? "text-success" : "text-warning"}`}>
                {result.correct ? "Correct!" : "Not quite yet"}
              </Text>
              <Text className="text-text-secondary text-[13px] font-grotesk mt-1">
                {result.correct ? `You earned +${result.xpAwarded} XP.` : "Try again after checking your algebra."}
              </Text>
            </View>
          ) : null}

          <View className="mt-4 rounded-3xl border border-border bg-surface-strong p-4 flex-row items-center justify-between">
            <View>
              <Text className="text-text-primary font-grotesk-semibold">Streak bonus</Text>
              <Text className="text-text-secondary text-[12px] font-grotesk mt-1">Return daily to build a challenge streak.</Text>
            </View>
            <Ionicons name="flame" size={20} color="#EF9F27" />
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
