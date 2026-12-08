import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// For local work with the /api function use `npx vercel dev` (runs Vite and api/send.js together).
export default defineConfig({ plugins: [react()] });
