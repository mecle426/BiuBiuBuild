/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', "system-ui", "sans-serif"],
        body: ['"Source Sans 3"', "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#14110f",
        paper: "#f4f1ea",
        accent: "#0d7377",
        sand: "#e7e0d4",
      },
      boxShadow: {
        panel: "0 20px 50px rgba(20,17,15,0.06)",
      },
    },
  },
  plugins: [],
};
