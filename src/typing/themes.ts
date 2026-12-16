export interface Theme {
  id: string;
  name: string;
  bg: string;
  bgAccent: string;
  text: string;
  sub: string;
  caret: string;
  accent: string;
  error: string;
  errorExtra: string;
  correct: string;
}

/**
 * Each theme is an "ink" for the console: the press stays paper & ink,
 * the instrument takes on the selected palette.
 */
export const THEMES: Theme[] = [
  {
    id: "obsidian",
    name: "Obsidian Amber",
    bg: "#141210",
    bgAccent: "#211D18",
    text: "#F3EEE2",
    sub: "#978D7E",
    caret: "#FF5A1F",
    accent: "#FF5A1F",
    error: "#FF6252",
    errorExtra: "#D93A2B",
    correct: "#2BD4A8",
  },
  {
    id: "cosmic",
    name: "Cosmic",
    bg: "#0B1024",
    bgAccent: "#161D3C",
    text: "#E9EDFF",
    sub: "#8590B9",
    caret: "#8C9BFF",
    accent: "#8C9BFF",
    error: "#FF7A90",
    errorExtra: "#D9455F",
    correct: "#34D6B0",
  },
  {
    id: "serika",
    name: "Serika Dark",
    bg: "#2B2C2E",
    bgAccent: "#383A3D",
    text: "#E8E3D5",
    sub: "#8E8F92",
    caret: "#F0C419",
    accent: "#F0C419",
    error: "#E55663",
    errorExtra: "#A3323D",
    correct: "#3ED6AE",
  },
  {
    id: "dracula",
    name: "Dracula",
    bg: "#23222E",
    bgAccent: "#302E40",
    text: "#F4F2FC",
    sub: "#9C97BB",
    caret: "#C4A1FF",
    accent: "#C4A1FF",
    error: "#FF6B7A",
    errorExtra: "#D63F55",
    correct: "#5EF0A0",
  },
  {
    id: "nord",
    name: "Nord",
    bg: "#242A33",
    bgAccent: "#303843",
    text: "#ECEFF4",
    sub: "#8C99AD",
    caret: "#88C0D0",
    accent: "#88C0D0",
    error: "#E06C75",
    errorExtra: "#BF616A",
    correct: "#A3D18C",
  },
  {
    id: "matrix",
    name: "Matrix",
    bg: "#050B07",
    bgAccent: "#0D1A11",
    text: "#C8FFD4",
    sub: "#4C8A60",
    caret: "#2BFF6C",
    accent: "#2BFF6C",
    error: "#FF4262",
    errorExtra: "#B31F3B",
    correct: "#2BFF6C",
  },
  {
    id: "rose",
    name: "Rosé",
    bg: "#1B1826",
    bgAccent: "#282334",
    text: "#F0EAF8",
    sub: "#9E93B9",
    caret: "#F0B6C0",
    accent: "#F0B6C0",
    error: "#F2648B",
    errorExtra: "#C43E66",
    correct: "#7ED6DF",
  },
];

export const DEFAULT_THEME_ID = "obsidian";

export const getTheme = (id: string): Theme =>
  THEMES.find((t) => t.id === id) || THEMES[0];
