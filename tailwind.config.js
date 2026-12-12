export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      keyframes: {
        shake: {
          "0%, 100%": { transform: "translateX(0) translateY(2px)" },
          "25%": { transform: "translateX(-2px) translateY(2px)" },
          "75%": { transform: "translateX(2px) translateY(2px)" },
        },
      },
      animation: {
        shake: "shake 140ms ease-in-out",
      },
    },
  },
  plugins: [],
};
