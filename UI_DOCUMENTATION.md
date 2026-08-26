# MathGPT UI Specification

## Overview
A modern, dark-themed AI chat application for solving math problems with a cosmic aesthetic. Built with React, TypeScript, and Tailwind CSS.

## Color Scheme

### Background
- Primary background: `bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950`
- Secondary surfaces: `bg-slate-800` with `border-slate-700/50`
- Hover states: `bg-slate-700/50`

### Accents
- Primary accent: `bg-cyan-600` (buttons, user messages)
- Hover accent: `bg-cyan-500`
- Border accent: `border-cyan-500/50`

### Text
- Primary text: `text-white`
- Secondary text: `text-slate-400`
- Placeholder text: `text-slate-500`

## Layout Structure

### 1. Header Bar
- **Position**: Fixed top, full width
- **Height**: Auto-sized with padding `px-6 py-4`
- **Background**: Transparent with bottom border `border-b border-slate-800/50`
- **Content**:
  - Left: Menu icon button (Menu from lucide-react)
  - Center: "MathGPT" text
  - Right: Plus icon button
- **Icon size**: `w-5 h-5`
- **Icon color**: `text-slate-400`
- **Buttons**: Rounded `rounded-lg` with hover effect `hover:bg-slate-800`

### 2. Main Chat Area
- **Layout**: Flex column, flex-1 (takes remaining space)
- **Overflow**: `overflow-y-auto`
- **Padding**: `px-6 py-8`
- **Max width**: Content constrained to `max-w-3xl mx-auto`

#### Empty State (No Messages)
- **Centered layout**: Flex column, items and justify center
- **Components** (top to bottom):
  1. **Cosmic Orb** (see Cosmic Orb section)
  2. **Greeting**: 
     - Text: "Hey! 👋"
     - Style: `text-3xl font-semibold text-white mb-2`
  3. **Subtitle**:
     - Text: "What math problem can I help with?"
     - Style: `text-lg text-slate-400 mb-8`
  4. **Quick Action Grid**:
     - Layout: `grid grid-cols-1 md:grid-cols-3 gap-3`
     - Max width: `max-w-2xl`
     - Contains 3 quick action buttons

#### Chat State (With Messages)
- Messages container: `max-w-3xl mx-auto`
- Each message rendered sequentially
- Typing indicator when AI is responding
- Auto-scroll to bottom on new messages

### 3. Input Area
- **Position**: Fixed bottom
- **Background**: `bg-slate-900/50 backdrop-blur-xl`
- **Border**: Top border `border-t border-slate-800/50`
- **Padding**: Container has `px-6 py-4`
- **Max width**: `max-w-3xl mx-auto`
- **Layout**: Flex row with gap-3

## Components

### Cosmic Orb
A decorative animated orb with layered gradients:

```tsx
- Outer layer: w-64 h-64, gradient blur-3xl with pulse animation
  - Colors: from-cyan-500/20 via-blue-500/20 to-purple-500/20
- Middle layer: inset-8, gradient blur-2xl
  - Colors: from-cyan-400/30 via-blue-400/30 to-purple-400/30
- Solid sphere: inset-16, gradient with border
  - Colors: from-slate-800 to-slate-900
  - Border: border-slate-700/50
  - Shadow: shadow-2xl
- Inner glow: inset-20, subtle gradient
  - Colors: from-cyan-500/10 to-purple-500/10
```

### Quick Action Button
**Structure**:
- Container: Flex column, items start
- Padding: `px-4 py-3`
- Border radius: `rounded-xl`
- Background: `bg-slate-800`
- Border: `border border-slate-700/50`
- Hover: `hover:bg-slate-700/50 hover:border-cyan-500/30`
- Transition: `transition-all duration-200`

**Content**:
- Label: `text-sm font-medium text-white`
- Description: `text-xs text-slate-400`
- Gap between: `gap-1`

**Three Default Actions**:
1. "Solve Equation" - "Help with algebra and equations"
2. "Calculus" - "Derivatives and integrals"
3. "Word Problems" - "Step-by-step solutions"

### Chat Message
**Layout**: Flex row with conditional alignment
- User messages: `justify-end`
- Assistant messages: `justify-start`
- Margin bottom: `mb-4`

**Message Bubble**:
- Max width: `max-w-[80%]`
- Padding: `px-4 py-3`
- Border radius: `rounded-2xl`

**User Message Styling**:
- Background: `bg-cyan-600`
- Text: `text-white`

**Assistant Message Styling**:
- Background: `bg-slate-800`
- Text: `text-slate-100`
- Border: `border border-slate-700/50`

**Text Content**:
- Style: `text-sm leading-relaxed`

### Typing Indicator
**Container**:
- Flex justify-start, mb-4
- Bubble: Same styling as assistant message

**Animation**:
- Three dots: `w-2 h-2 bg-slate-500 rounded-full`
- Animate: `animate-bounce`
- Staggered delays: 0ms, 150ms, 300ms

### Input Field
**Text Input**:
- Width: `flex-1`
- Padding: `px-4 py-3 pr-12`
- Border radius: `rounded-xl`
- Background: `bg-slate-800`
- Border: `border border-slate-700/50`
- Text color: `text-white`
- Placeholder: `text-slate-500` - "Ask me anything..."
- Focus: `focus:outline-none focus:border-cyan-500/50`
- Transition: `transition-colors`

**Send Button**:
- Padding: `p-3`
- Border radius: `rounded-xl`
- Background: `bg-cyan-600`
- Hover: `hover:bg-cyan-500`
- Disabled: `disabled:bg-slate-700 disabled:cursor-not-allowed`
- Icon: Send icon from lucide-react, `w-5 h-5 text-white`
- Transition: `transition-colors`

## Interactions

### Input Behavior
- Type in input field to enter message
- Press Enter or click Send button to submit
- Input clears after sending
- Send button disabled when input is empty

### Message Flow
1. User types and sends message
2. User message appears on right side
3. Typing indicator shows (3 animated dots)
4. After ~1 second delay, assistant response appears on left
5. Auto-scroll to latest message

### Quick Actions
- Click quick action button to populate input field with template text
- User can then modify and send

## State Management

### Messages State
```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}
```

### App States
- `messages`: Array of Message objects
- `input`: Current input text
- `isTyping`: Boolean for showing typing indicator

## Responsive Behavior
- Quick action grid: 1 column on mobile, 3 columns on desktop (md breakpoint)
- Message bubbles: Max 80% width to prevent stretching
- Container max-width: 3xl (48rem) for optimal reading
- Full height layout: Uses `size-full` and flex column

## Icons Used (from lucide-react)
- Send: Submit message button
- Plus: New chat button (header)
- Menu: Navigation menu button (header)

## Animations
- Cosmic orb: `animate-pulse` on outer gradient
- Typing dots: `animate-bounce` with staggered delays
- Smooth scroll: `behavior: 'smooth'` on new messages
- Transitions: `transition-all duration-200` on interactive elements

## Typography
- Heading: 3xl, semibold
- Subtitle: lg, regular
- Message text: sm, leading-relaxed
- Button labels: sm, medium
- Button descriptions: xs, regular

## Accessibility Considerations
- Disabled state on send button when no input
- Focus states on input field
- Semantic HTML structure
- Keyboard support (Enter to send)
