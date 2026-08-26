import React, { useEffect, useMemo, useState } from "react";
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { getRooms, type Room } from "../lib/api";

const TRACKS = ["All", "JEE", "SAT", "A-Level", "General"] as const;
type Track = (typeof TRACKS)[number];

export default function RoomsScreen() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<Track>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getRooms(selectedTrack === "All" ? undefined : selectedTrack);
        if (mounted) setRooms(data);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Failed to load rooms");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [selectedTrack]);

  const filteredRooms = useMemo(() => rooms, [rooms]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-xl items-center justify-center mr-2" activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color="#f4f7fb" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-text-primary text-[18px] font-grotesk-semibold">Community rooms</Text>
          <Text className="text-text-secondary text-[12px] font-grotesk">Study together, ask questions, and share solutions</Text>
        </View>
      </View>

      <View className="px-4 pt-4 pb-2 flex-row flex-wrap gap-2">
        {TRACKS.map((track) => {
          const active = track === selectedTrack;
          return (
            <TouchableOpacity
              key={track}
              onPress={() => {
                setLoading(true);
                setSelectedTrack(track);
              }}
              className={`px-3 py-2 rounded-full border ${active ? "bg-accent border-accent" : "bg-surface-strong border-border"}`}
              activeOpacity={0.8}
            >
              <Text className={`text-[12px] font-grotesk-semibold ${active ? "text-white" : "text-text-secondary"}`}>
                {track}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#8B7FF0" />
          <Text className="text-text-secondary font-grotesk mt-3">Loading rooms...</Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="alert-circle-outline" size={42} color="#EF9F27" />
          <Text className="text-text-primary font-grotesk-semibold mt-3 text-center">Could not load rooms</Text>
          <Text className="text-text-secondary font-grotesk text-center mt-2">{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push(`/room/${item.id}`)}
              className="mb-3 rounded-3xl border border-border bg-surface-strong p-4"
              activeOpacity={0.85}
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-text-primary text-[16px] font-grotesk-semibold">{item.name}</Text>
                  <Text className="text-text-secondary text-[12px] font-grotesk mt-1">{item.exam_track || "General"} • {item.member_count} members</Text>
                </View>
                <Ionicons name="arrow-forward" size={18} color="#8B7FF0" />
              </View>
              <View className="mt-3 flex-row items-center">
                <View className="px-2.5 py-1 rounded-full bg-accent/15 border border-accent/30">
                  <Text className="text-accent text-[11px] font-grotesk-semibold">Live help</Text>
                </View>
                <Text className="text-text-muted text-[11px] font-grotesk ml-2">Open to browse problems and explanations</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <Ionicons name="people-outline" size={42} color="#9490B8" />
              <Text className="text-text-primary font-grotesk-semibold mt-3">No rooms yet</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
