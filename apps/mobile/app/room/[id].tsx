import React, { useEffect, useMemo, useState } from "react";
import { View, Text, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { createRoomPost, getRoomPosts, upvoteRoomPost, type Room, type RoomPost } from "../../lib/api";

type RoomDetailResponse = {
  room: Room;
  posts: RoomPost[];
};

export default function RoomDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);
  const [room, setRoom] = useState<Room | null>(null);
  const [posts, setPosts] = useState<RoomPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [problemLatex, setProblemLatex] = useState("");
  const [solutionLatex, setSolutionLatex] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;

    let mounted = true;
    (async () => {
      try {
        const data: RoomDetailResponse = await getRoomPosts(roomId);
        if (mounted) {
          setRoom(data.room);
          setPosts(data.posts);
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Failed to load room");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [roomId]);

  const refreshPosts = async () => {
    if (!roomId) return;
    const data: RoomDetailResponse = await getRoomPosts(roomId);
    setRoom(data.room);
    setPosts(data.posts);
  };

  const handleSubmit = async () => {
    if (!roomId || !explanation.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await createRoomPost(roomId, {
        explanation: explanation.trim(),
        problemLatex: problemLatex.trim() || null,
        solutionLatex: solutionLatex.trim() || null,
      });
      setExplanation("");
      setProblemLatex("");
      setSolutionLatex("");
      await refreshPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post to room");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (postId: string) => {
    if (!roomId) return;
    try {
      const updated = await upvoteRoomPost(roomId, postId);
      setPosts((prev) => prev.map((post) => (post.id === updated.id ? updated : post)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upvote post");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-xl items-center justify-center mr-2" activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color="#f4f7fb" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-text-primary text-[18px] font-grotesk-semibold">{room?.name || "Room"}</Text>
          <Text className="text-text-secondary text-[12px] font-grotesk">{room?.exam_track || "General"} • {room?.member_count || 0} members</Text>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#8B7FF0" />
          <Text className="text-text-secondary font-grotesk mt-3">Loading room...</Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="alert-circle-outline" size={42} color="#E24B4A" />
          <Text className="text-text-primary font-grotesk-semibold mt-3 text-center">Could not open room</Text>
          <Text className="text-text-secondary font-grotesk text-center mt-2">{error}</Text>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            renderItem={({ item }) => (
              <View className="mb-3 rounded-3xl border border-border bg-surface-strong p-4">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    {item.problem_latex ? (
                      <Text className="text-text-primary font-grotesk-semibold text-[14px]">{item.problem_latex}</Text>
                    ) : null}
                    <Text className="text-text-secondary text-[13px] font-grotesk mt-2 leading-5">{item.explanation}</Text>
                    {item.solution_latex ? (
                      <Text className="text-text-muted text-[12px] font-grotesk mt-2">Solution: {item.solution_latex}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity onPress={() => handleUpvote(item.id)} className="items-center px-2 py-1 rounded-2xl bg-accent/15 border border-accent/25" activeOpacity={0.8}>
                    <Ionicons name="arrow-up" size={14} color="#8B7FF0" />
                    <Text className="text-accent text-[11px] font-grotesk-semibold mt-0.5">{item.upvotes}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View className="items-center justify-center py-16">
                <Ionicons name="chatbubble-ellipses-outline" size={42} color="#9490B8" />
                <Text className="text-text-primary font-grotesk-semibold mt-3">No posts yet</Text>
                <Text className="text-text-secondary font-grotesk text-center mt-2 px-8">Be the first to share a solution or explanation.</Text>
              </View>
            }
          />

          <View className="border-t border-border bg-background px-4 py-3">
            <Text className="text-text-secondary text-[12px] font-grotesk-semibold mb-2">Share with the room</Text>
            <View className="rounded-3xl border border-border bg-surface-strong p-3">
              <TextInput
                value={problemLatex}
                onChangeText={setProblemLatex}
                placeholder="Problem in LaTeX (optional)"
                placeholderTextColor="#8894a7"
                className="text-text-primary font-grotesk text-[13px] mb-2"
              />
              <TextInput
                value={solutionLatex}
                onChangeText={setSolutionLatex}
                placeholder="Solution in LaTeX (optional)"
                placeholderTextColor="#8894a7"
                className="text-text-primary font-grotesk text-[13px] mb-2"
              />
              <TextInput
                value={explanation}
                onChangeText={setExplanation}
                placeholder="Explain it in plain language"
                placeholderTextColor="#8894a7"
                className="text-text-primary font-grotesk text-[13px] min-h-[56px]"
                multiline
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
                  <Text className="text-white font-grotesk-semibold">Post to room</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
