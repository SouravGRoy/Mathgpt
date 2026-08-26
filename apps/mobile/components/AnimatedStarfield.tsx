import React, { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

type Star = {
  id: number;
  top: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
  opacity: number;
};

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function AnimatedStarfield() {
  const stars = useMemo<Star[]>(
    () =>
      Array.from({ length: 18 }).map((_, index) => ({
        id: index,
        top: randomBetween(2, 92),
        left: randomBetween(2, 96),
        size: randomBetween(1.5, 4.2),
        duration: randomBetween(3200, 7200),
        delay: randomBetween(0, 2400),
        driftX: randomBetween(-12, 12),
        driftY: randomBetween(-22, 22),
        opacity: randomBetween(0.18, 0.65),
      })),
    []
  );

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.nebulaTop} />
      <View style={styles.nebulaBottom} />
      <View style={styles.nebulaCenter} />
      {stars.map((star) => (
        <FloatingStar key={star.id} star={star} />
      ))}
    </View>
  );
}

function FloatingStar({ star }: { star: Star }) {
  const float = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatAnim = Animated.loop(
      Animated.sequence([
        Animated.delay(star.delay),
        Animated.timing(float, {
          toValue: 1,
          duration: star.duration,
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: star.duration,
          useNativeDriver: true,
        }),
      ])
    );

    const twinkleAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(twinkle, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ])
    );

    floatAnim.start();
    twinkleAnim.start();

    return () => {
      floatAnim.stop();
      twinkleAnim.stop();
    };
  }, [float, star.delay, star.duration, twinkle]);

  const translateX = float.interpolate({ inputRange: [0, 1], outputRange: [0, star.driftX] });
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, star.driftY] });
  const opacity = twinkle.interpolate({ inputRange: [0, 1], outputRange: [star.opacity * 0.45, star.opacity] });

  return (
    <Animated.View
      style={[
        styles.star,
        {
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
          top: `${star.top}%`,
          left: `${star.left}%`,
          opacity,
          transform: [{ translateX }, { translateY }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  nebulaTop: {
    position: "absolute",
    top: -70,
    right: -40,
    width: 260,
    height: 260,
    borderRadius: 9999,
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    transform: [{ scale: 1.15 }],
  },
  nebulaBottom: {
    position: "absolute",
    bottom: -120,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 9999,
    backgroundColor: "rgba(6, 182, 212, 0.06)",
    transform: [{ scale: 1.2 }],
  },
  nebulaCenter: {
    position: "absolute",
    top: "35%",
    left: "20%",
    width: 180,
    height: 180,
    borderRadius: 9999,
    backgroundColor: "rgba(168, 85, 247, 0.05)",
  },
  star: {
    position: "absolute",
    backgroundColor: "#e0f7ff",
    shadowColor: "#9be7ff",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});

export default AnimatedStarfield;
