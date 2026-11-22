import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        ink: "var(--ink)",
        card: "var(--card)",
        muted: "var(--muted)",
        track: "var(--track)",
        accent: "var(--accent)",
        "btn-bg": "var(--btn-bg)",
        "btn-fg": "var(--btn-fg)",
        "glass-bg": "var(--glass-bg)",
        "glass-border": "var(--glass-border)",
        amber: "#E3A634",
        "fixed-dark": "#1B1B18",
      },
      borderRadius: {
        glass: "28px",
        item: "24px",
        macro: "20px",
        pill: "999px",
        nav: "28px",
      },
      boxShadow: {
        glass: "inset 0 1px 0 var(--glass-border), 0 8px 24px rgba(0,0,0,0.08)",
        sticker: "0 6px 8px rgba(0,0,0,0.22)",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
