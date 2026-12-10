import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { canvas: "#F5F7FA", surface: "#FFFFFF", indigoDeep: "#37368A", tealDeep: "#006C68" },
    },
  },
  plugins: [],
} satisfies Config;
