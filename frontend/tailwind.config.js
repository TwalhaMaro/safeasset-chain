/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        app: {
          canvas: "#f5f4ee",
          surface: "#fffdf7",
          surfaceMuted: "#eef1ee",
          line: "#d9dfdb",
          ink: "#11212d",
          muted: "#53606d",
          navy: "#12283a",
          navySoft: "#1f3f59",
          emerald: "#0f7a62",
          emeraldSoft: "#d8f0e8",
          amber: "#b26b00",
          amberSoft: "#fbe6be",
          red: "#b33a2f",
          redSoft: "#f6d8d3"
        }
      },
      boxShadow: {
        panel: "0 18px 48px rgba(17, 33, 45, 0.08)",
        soft: "0 8px 28px rgba(17, 33, 45, 0.08)"
      },
      fontFamily: {
        sans: ["Aptos", "\"Segoe UI Variable\"", "\"Segoe UI\"", "sans-serif"]
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(17, 33, 45, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(17, 33, 45, 0.04) 1px, transparent 1px)"
      }
    }
  },
  plugins: []
};
