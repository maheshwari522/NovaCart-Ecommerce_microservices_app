/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101113",
        cream: "#f6f3ec",
        clay: "#e8dfcf",
        ember: "#d95d39",
        pine: "#264653"
      }
    }
  },
  plugins: []
};
