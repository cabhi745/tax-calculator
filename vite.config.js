import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static output in dist/ — deploy that folder to S3 + CloudFront.
export default defineConfig({
  plugins: [react()],
});
