import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem" },
    extend: {
      fontFamily: {
        display: ['"Chelsea Market"', "cursive"],
        sans: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        popover: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        primary: { DEFAULT: "#B935E6", foreground: "#ffffff" },
        brand: {
          pink: "#E62291",
          purple: "#B935E6",
          blue: "#3B54F4",
          teal: "#28DFB1",
          yellow: "#FFC219",
          dark: "#1D1D1B",
          cream: "#FBF8F4",
          sand: "#F4EEE6",
        },
        ink: { DEFAULT: "#1D1D1B", soft: "#55534E", faint: "#8A867E" },
      },
      borderRadius: {
        xl: "14px",
        "2xl": "18px",
        "3xl": "22px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(29,29,27,0.04), 0 4px 16px -4px rgba(29,29,27,0.06)",
        lift: "0 2px 4px rgba(29,29,27,0.04), 0 12px 32px -8px rgba(29,29,27,0.12)",
        ring: "0 0 0 4px rgba(185,53,230,0.12)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        floaty: "floaty 6s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
