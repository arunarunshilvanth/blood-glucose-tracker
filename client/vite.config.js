import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// NEW: Import Tailwind CSS
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // NEW
  ],
});