export const SEASON_THEME_CLASS: Record<string, string> = {
  default: "bg-[linear-gradient(120deg,#5e1a30,#8f2546,#c47892)]",
  noel: "bg-[linear-gradient(120deg,#7a1f3d,#b23a48,#c9a227)]",
  valentin: "bg-[linear-gradient(120deg,#8e1f46,#d4547a,#f2b8c6)]",
  ete: "bg-[linear-gradient(120deg,#b8741a,#e0a63c,#f3d9a4)] text-[#3b2a10]",
  printemps: "bg-[linear-gradient(120deg,#4f7a55,#8db08f,#f2d9df)] text-[#23331f]",
  automne: "bg-[linear-gradient(120deg,#6b3b1f,#a9663a,#d9b07a)]",
  hiver: "bg-[linear-gradient(120deg,#334b6b,#5d7fa6,#c9d8e8)]",
  rentree: "bg-[linear-gradient(120deg,#334b6b,#5d7fa6,#a9c1d9)]",
  "black-friday": "bg-[linear-gradient(120deg,#1c1a1a,#3a3333,#5a4c4c)]",
  paques: "bg-[linear-gradient(120deg,#4f7a55,#8db08f,#d9e6c9)] text-[#23331f]",
  ramadan: "bg-[linear-gradient(120deg,#1f4d4a,#2f7a72,#d4b46a)]",
  soldes: "bg-[linear-gradient(120deg,#8c2d2d,#c4563d,#e8b48c)] text-[#3a1d12]",
  femme: "bg-[linear-gradient(120deg,#7d2155,#c04f8a,#f0b8d4)]",
  travail: "bg-[linear-gradient(120deg,#6d5a12,#b39a2a,#ead98a)] text-[#332b08]",
  national: "bg-[linear-gradient(120deg,#c25a14,#f2f0e6,#2f7a4a)] text-[#3a2612]",
  halloween: "bg-[linear-gradient(120deg,#2a1930,#6b3a12,#d97706)]",
  sylvestre: "bg-[linear-gradient(120deg,#1b1a24,#4a3a1c,#c9a227)]",
  custom: "bg-[var(--bordeaux)]",
};

export function seasonThemeClass(theme?: string | null): string {
  return SEASON_THEME_CLASS[theme || "default"] || SEASON_THEME_CLASS.default;
}
