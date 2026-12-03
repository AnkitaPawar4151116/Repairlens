/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#091321",
        surface: "#101D2E",
        card: "#142338",
        primary: "#68B9FF",
        cyan: "#37D6E8",
        ink: "#F4F8FF",
        muted: "#A7B7CA",
        success: "#35C98B",
        warning: "#F5B84B",
        danger: "#F16D78",
      },
      fontFamily: {
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
        display: ['"Space Grotesk Variable"', '"Inter Variable"', "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 48px -12px rgba(104,185,255,0.35)",
      },
      keyframes: {
        scan: { "0%": { top: "0%" }, "100%": { top: "100%" } },
      },
      animation: { scan: "scan 2.2s ease-in-out infinite alternate" },
    },
  },
  plugins: [],
};
