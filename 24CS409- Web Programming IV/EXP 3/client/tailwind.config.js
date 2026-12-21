/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        primary: "#6366F1",
        secondary: "#8B5CF6",
        accent: "#14B8A6",
        sidebar: "#111827",
      },
    },
  },
  plugins: [],
};
