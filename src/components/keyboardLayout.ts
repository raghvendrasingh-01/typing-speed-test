export type FingerZone =
  | "l-pinky"
  | "l-ring"
  | "l-middle"
  | "l-index"
  | "r-index"
  | "r-middle"
  | "r-ring"
  | "r-pinky"
  | "thumb";

export interface KeyDef {
  id: string;
  label: string;
  shiftLabel?: string;
  char?: string;
  shiftChar?: string;
  matchKeys: string[];
  width: number;
  finger: FingerZone;
  hand: "left" | "right" | "both";
  isModifier?: boolean;
  homing?: boolean;
}

export const FINGER_COLORS: Record<FingerZone, string> = {
  "l-pinky": "#A855F7",
  "r-pinky": "#A855F7",
  "l-ring": "#3B82F6",
  "r-ring": "#3B82F6",
  "l-middle": "#00CEA8",
  "r-middle": "#00CEA8",
  "l-index": "#FF7A1A",
  "r-index": "#F59E0B",
  thumb: "#EC4899",
};

export const FINGER_LABELS: { label: string; color: string }[] = [
  { label: "Pinky", color: "#A855F7" },
  { label: "Ring", color: "#3B82F6" },
  { label: "Middle", color: "#00CEA8" },
  { label: "L Index", color: "#FF7A1A" },
  { label: "R Index", color: "#F59E0B" },
  { label: "Thumb", color: "#EC4899" },
];

export const SHIFTED_SYMBOLS = new Set('!@#$%^&*()_+{}|:"<>?~'.split(""));

export const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { id: "`", label: "`", shiftLabel: "~", char: "`", shiftChar: "~", matchKeys: ["`", "~"], width: 1, finger: "l-pinky", hand: "left" },
    { id: "1", label: "1", shiftLabel: "!", char: "1", shiftChar: "!", matchKeys: ["1", "!"], width: 1, finger: "l-pinky", hand: "left" },
    { id: "2", label: "2", shiftLabel: "@", char: "2", shiftChar: "@", matchKeys: ["2", "@"], width: 1, finger: "l-ring", hand: "left" },
    { id: "3", label: "3", shiftLabel: "#", char: "3", shiftChar: "#", matchKeys: ["3", "#"], width: 1, finger: "l-middle", hand: "left" },
    { id: "4", label: "4", shiftLabel: "$", char: "4", shiftChar: "$", matchKeys: ["4", "$"], width: 1, finger: "l-index", hand: "left" },
    { id: "5", label: "5", shiftLabel: "%", char: "5", shiftChar: "%", matchKeys: ["5", "%"], width: 1, finger: "l-index", hand: "left" },
    { id: "6", label: "6", shiftLabel: "^", char: "6", shiftChar: "^", matchKeys: ["6", "^"], width: 1, finger: "r-index", hand: "right" },
    { id: "7", label: "7", shiftLabel: "&", char: "7", shiftChar: "&", matchKeys: ["7", "&"], width: 1, finger: "r-index", hand: "right" },
    { id: "8", label: "8", shiftLabel: "*", char: "8", shiftChar: "*", matchKeys: ["8", "*"], width: 1, finger: "r-middle", hand: "right" },
    { id: "9", label: "9", shiftLabel: "(", char: "9", shiftChar: "(", matchKeys: ["9", "("], width: 1, finger: "r-ring", hand: "right" },
    { id: "0", label: "0", shiftLabel: ")", char: "0", shiftChar: ")", matchKeys: ["0", ")"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "-", label: "-", shiftLabel: "_", char: "-", shiftChar: "_", matchKeys: ["-", "_"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "=", label: "=", shiftLabel: "+", char: "=", shiftChar: "+", matchKeys: ["=", "+"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "backspace", label: "Backspace", matchKeys: ["Backspace"], width: 2, finger: "r-pinky", hand: "right", isModifier: true },
  ],
  [
    { id: "tab", label: "Tab", matchKeys: ["Tab"], width: 1.5, finger: "l-pinky", hand: "left", isModifier: true },
    { id: "q", label: "Q", char: "q", shiftChar: "Q", matchKeys: ["q", "Q"], width: 1, finger: "l-pinky", hand: "left" },
    { id: "w", label: "W", char: "w", shiftChar: "W", matchKeys: ["w", "W"], width: 1, finger: "l-ring", hand: "left" },
    { id: "e", label: "E", char: "e", shiftChar: "E", matchKeys: ["e", "E"], width: 1, finger: "l-middle", hand: "left" },
    { id: "r", label: "R", char: "r", shiftChar: "R", matchKeys: ["r", "R"], width: 1, finger: "l-index", hand: "left" },
    { id: "t", label: "T", char: "t", shiftChar: "T", matchKeys: ["t", "T"], width: 1, finger: "l-index", hand: "left" },
    { id: "y", label: "Y", char: "y", shiftChar: "Y", matchKeys: ["y", "Y"], width: 1, finger: "r-index", hand: "right" },
    { id: "u", label: "U", char: "u", shiftChar: "U", matchKeys: ["u", "U"], width: 1, finger: "r-index", hand: "right" },
    { id: "i", label: "I", char: "i", shiftChar: "I", matchKeys: ["i", "I"], width: 1, finger: "r-middle", hand: "right" },
    { id: "o", label: "O", char: "o", shiftChar: "O", matchKeys: ["o", "O"], width: 1, finger: "r-ring", hand: "right" },
    { id: "p", label: "P", char: "p", shiftChar: "P", matchKeys: ["p", "P"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "[", label: "[", shiftLabel: "{", char: "[", shiftChar: "{", matchKeys: ["[", "{"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "]", label: "]", shiftLabel: "}", char: "]", shiftChar: "}", matchKeys: ["]", "}"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "\\", label: "\\", shiftLabel: "|", char: "\\", shiftChar: "|", matchKeys: ["\\", "|"], width: 1.5, finger: "r-pinky", hand: "right" },
  ],
  [
    { id: "caps", label: "Caps", matchKeys: ["CapsLock"], width: 1.75, finger: "l-pinky", hand: "left", isModifier: true },
    { id: "a", label: "A", char: "a", shiftChar: "A", matchKeys: ["a", "A"], width: 1, finger: "l-pinky", hand: "left" },
    { id: "s", label: "S", char: "s", shiftChar: "S", matchKeys: ["s", "S"], width: 1, finger: "l-ring", hand: "left" },
    { id: "d", label: "D", char: "d", shiftChar: "D", matchKeys: ["d", "D"], width: 1, finger: "l-middle", hand: "left" },
    { id: "f", label: "F", char: "f", shiftChar: "F", matchKeys: ["f", "F"], width: 1, finger: "l-index", hand: "left", homing: true },
    { id: "g", label: "G", char: "g", shiftChar: "G", matchKeys: ["g", "G"], width: 1, finger: "l-index", hand: "left" },
    { id: "h", label: "H", char: "h", shiftChar: "H", matchKeys: ["h", "H"], width: 1, finger: "r-index", hand: "right" },
    { id: "j", label: "J", char: "j", shiftChar: "J", matchKeys: ["j", "J"], width: 1, finger: "r-index", hand: "right", homing: true },
    { id: "k", label: "K", char: "k", shiftChar: "K", matchKeys: ["k", "K"], width: 1, finger: "r-middle", hand: "right" },
    { id: "l", label: "L", char: "l", shiftChar: "L", matchKeys: ["l", "L"], width: 1, finger: "r-ring", hand: "right" },
    { id: ";", label: ";", shiftLabel: ":", char: ";", shiftChar: ":", matchKeys: [";", ":"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "'", label: "'", shiftLabel: '"', char: "'", shiftChar: '"', matchKeys: ["'", '"'], width: 1, finger: "r-pinky", hand: "right" },
    { id: "enter", label: "Enter", matchKeys: ["Enter", "\n"], width: 2.25, finger: "r-pinky", hand: "right", isModifier: true },
  ],
  [
    { id: "shift-l", label: "Shift", matchKeys: ["Shift"], width: 2.25, finger: "l-pinky", hand: "left", isModifier: true },
    { id: "z", label: "Z", char: "z", shiftChar: "Z", matchKeys: ["z", "Z"], width: 1, finger: "l-pinky", hand: "left" },
    { id: "x", label: "X", char: "x", shiftChar: "X", matchKeys: ["x", "X"], width: 1, finger: "l-ring", hand: "left" },
    { id: "c", label: "C", char: "c", shiftChar: "C", matchKeys: ["c", "C"], width: 1, finger: "l-middle", hand: "left" },
    { id: "v", label: "V", char: "v", shiftChar: "V", matchKeys: ["v", "V"], width: 1, finger: "l-index", hand: "left" },
    { id: "b", label: "B", char: "b", shiftChar: "B", matchKeys: ["b", "B"], width: 1, finger: "l-index", hand: "left" },
    { id: "n", label: "N", char: "n", shiftChar: "N", matchKeys: ["n", "N"], width: 1, finger: "r-index", hand: "right" },
    { id: "m", label: "M", char: "m", shiftChar: "M", matchKeys: ["m", "M"], width: 1, finger: "r-index", hand: "right" },
    { id: ",", label: ",", shiftLabel: "<", char: ",", shiftChar: "<", matchKeys: [",", "<"], width: 1, finger: "r-middle", hand: "right" },
    { id: ".", label: ".", shiftLabel: ">", char: ".", shiftChar: ">", matchKeys: [".", ">"], width: 1, finger: "r-ring", hand: "right" },
    { id: "/", label: "/", shiftLabel: "?", char: "/", shiftChar: "?", matchKeys: ["/", "?"], width: 1, finger: "r-pinky", hand: "right" },
    { id: "shift-r", label: "Shift", matchKeys: ["Shift"], width: 2.75, finger: "r-pinky", hand: "right", isModifier: true },
  ],
  [
    { id: "ctrl-l", label: "Ctrl", matchKeys: ["Control"], width: 1.5, finger: "l-pinky", hand: "left", isModifier: true },
    { id: "alt-l", label: "Alt", matchKeys: ["Alt"], width: 1.25, finger: "thumb", hand: "left", isModifier: true },
    { id: "cmd-l", label: "Cmd", matchKeys: ["Meta"], width: 1.5, finger: "thumb", hand: "left", isModifier: true },
    { id: " ", label: "Space", char: " ", matchKeys: [" ", "Spacebar"], width: 6.5, finger: "thumb", hand: "both" },
    { id: "cmd-r", label: "Cmd", matchKeys: ["Meta"], width: 1.5, finger: "thumb", hand: "right", isModifier: true },
    { id: "alt-r", label: "Alt", matchKeys: ["Alt"], width: 1.25, finger: "thumb", hand: "right", isModifier: true },
    { id: "ctrl-r", label: "Ctrl", matchKeys: ["Control"], width: 1.5, finger: "r-pinky", hand: "right", isModifier: true },
  ],
];

export const needsShiftFor = (ch: string): "shift-l" | "shift-r" | null => {
  if (!ch || ch.length !== 1) return null;
  const isUpper = ch >= "A" && ch <= "Z";
  const isShiftedSym = SHIFTED_SYMBOLS.has(ch);
  if (!isUpper && !isShiftedSym) return null;

  for (const row of KEYBOARD_ROWS) {
    for (const k of row) {
      if (k.shiftChar === ch) {
        return k.hand === "left" ? "shift-r" : "shift-l";
      }
    }
  }
  return null;
};
