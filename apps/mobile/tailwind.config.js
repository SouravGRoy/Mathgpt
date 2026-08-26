/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "#0b0f14",
        surface: "#141a22",
        "surface-strong": "#1b2330",
        sidebar: "#0f141c",
        "sidebar-hover": "#1a2230",
        "sidebar-active": "#243145",
        border: "#2a3647",
        "text-primary": "#f4f7fb",
        "text-secondary": "#c0cad6",
        "text-muted": "#8894a7",
        accent: "#2dd4bf",
        "accent-hover": "#14b8a6",
        "accent-ink": "#0f766e",
        "user-bubble": "#203042",
        "assistant-bubble": "#141a22",
        danger: "#f87171",
      },
      fontFamily: {
        grotesk: ["SpaceGrotesk_400Regular"],
        "grotesk-medium": ["SpaceGrotesk_500Medium"],
        "grotesk-semibold": ["SpaceGrotesk_600SemiBold"],
        "grotesk-bold": ["SpaceGrotesk_700Bold"],
      },
    },
  },
  plugins: [],
};
