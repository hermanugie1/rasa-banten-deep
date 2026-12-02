/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F7F1E7",
        terracotta: "var(--color-terracotta, #9B4935)",
        "dark-brown": "var(--color-dark-brown, #603B2C)",
        gold: "var(--color-gold, #C49A54)",
      },
      fontFamily: {
        serif: ["'Playfair Display'", "Georgia", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [
    // Plugin ini yang bikin teks dari React Quill jadi rapi (ada jarak antar paragraf, list, dll)
    require('@tailwindcss/typography'),
  ],
};