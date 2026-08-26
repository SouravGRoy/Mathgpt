import React, { useState } from 'react';
import { Text, View, TouchableOpacity, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = { data: { industry?: string; jobTitle?: string; projectSuggestion?: string; projectUrl?: string } };

export const CareerCard: React.FC<Props> = ({ data }) => {
  const [dismissed, setDismissed] = useState(false);
  if (!data || dismissed) return null;
  return (
    <View style={{ padding: 10, backgroundColor: '#1A1730', borderRadius: 8 }}>
      <Text style={{ color: '#8B7FF0', fontWeight: '700' }}>{data.jobTitle}</Text>
      <Text style={{ color: '#9490B8' }}>{data.industry}</Text>
      {data.projectUrl ? (
        <TouchableOpacity onPress={() => Linking.openURL(data.projectUrl)}>
          <Text style={{ color: '#5B4FE8' }}>{data.projectSuggestion}</Text>
        </TouchableOpacity>
      ) : (
        <Text style={{ color: '#9490B8' }}>{data.projectSuggestion}</Text>
      )}
      <TouchableOpacity onPress={async () => { await AsyncStorage.setItem('career_dismissed', '1'); setDismissed(true); }}>
        <Text style={{ color: '#E24B4A' }}>Dismiss</Text>
      </TouchableOpacity>
    </View>
  );
};

export default CareerCard;
