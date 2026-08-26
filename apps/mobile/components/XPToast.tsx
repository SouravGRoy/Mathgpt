import React, { useEffect } from 'react';
import { Animated, Text, View } from 'react-native';

type Props = { xp: number; onDone?: () => void };

export const XPToast: React.FC<Props> = ({ xp, onDone }) => {
  const anim = new Animated.Value(0);
  useEffect(() => {
    Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: true })
    ]).start(() => onDone && onDone());
  }, []);
  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0,1], outputRange: [40,0] }) }] }}>
      <View style={{ backgroundColor: '#5B4FE8', padding: 12, borderRadius: 8 }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>+{xp} XP</Text>
      </View>
    </Animated.View>
  );
};

export default XPToast;
