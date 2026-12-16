/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Anton", "Impact", "Haettenschweiler", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        sans: ['"Instrument Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: {
          DEFAULT: "#EFE9DC",
          light: "#F7F3EA",
          deep: "#E1D8C7",
        },
        ink: {
          DEFAULT: "#141311",
          soft: "#211E1A",
          panel: "#171512",
          mute: "#625B50",
        },
        vermilion: {
          DEFAULT: "#EB4419",
          deep: "#BE320C",
        },
        acid: "#D9F24B",
        mint: "#1C9B7D",
      },
      boxShadow: {
        "hard-sm": "3px 3px 0 0 var(--ink)",
        hard: "4px 4px 0 0 var(--ink)",
        "hard-lg": "6px 6px 0 0 var(--ink)",
      },
    },
  },
  plugins: [],
};
