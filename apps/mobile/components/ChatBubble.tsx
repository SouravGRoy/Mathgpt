import React from 'react';
import { Text, View } from 'react-native';
import { parseKaTeXSegments, Segment } from '../lib/katex-render';

type Props = { content: string; verified?: boolean | null; careerLink?: Record<string, string> | null };

function RenderSegment({ s }: { s: Segment }) {
  if (s.type === 'text') return <Text>{s.content}</Text>;
  if (s.type === 'math-inline') return <Text style={{ fontStyle: 'italic' }}>{`$${s.content}$`}</Text>;
  return <Text style={{ fontWeight: '600' }}>{`$$${s.content}$$`}</Text>;
}

export const ChatBubble: React.FC<Props> = ({ content, verified = null }) => {
  const segments = parseKaTeXSegments(content);
  return (
    <View style={{ padding: 12 }}>
      {segments.map((s, idx) => (
        <RenderSegment key={idx} s={s} />
      ))}
      {verified === true && <Text style={{ color: '#1D9E75' }}>Verified ✓</Text>}
      {verified === false && <Text style={{ color: '#EF9F27' }}>Check answers ↗</Text>}
    </View>
  );
};

export default ChatBubble;
