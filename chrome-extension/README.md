# VeriRadar Chrome Browser Extension (Manifest V3)

Verify images, social media captions, and webpage claims directly inside Google Chrome using the **AI-Powered Multimodal Misinformation Detection and Fact Verification System** backend.

## Features
- **Right-click image verification**: Right-click any image on a webpage and choose **Verify Image with VeriRadar**.
- **Right-click text claim verification**: Highlight a headline or claim and choose **Verify Selected Claim with VeriRadar**.
- **Interactive on-page image picker**: Click **Pick Image on Page** inside the popup to visually highlight and select any image.
- **Active post extraction**: Best-effort extraction for **Instagram**, **Facebook**, **LinkedIn**, **X / Twitter**, and standard websites, with editable caption/URL fields and graceful manual fallback.
- **Real-time 4-stage / 10-agent progress**: Streams live Server-Sent Events (SSE) from `/api/analyses/start` and `/api/analyses/:id/stream`.
- **Compact verdict & full report link**: Displays verdict, Evidence-Support Score (0–100), key findings, top clickable sources, and a **View Full Report** button opening the full A–J dossier.

## Installation (Chrome Developer Mode)
1. Ensure your VeriRadar server is running (e.g., `http://localhost:3000` or your deployed HTTPS Cloud Run URL).
2. Open `chrome://extensions` in Google Chrome.
3. Toggle **Developer mode** ON in the upper-right corner.
4. Click **Load unpacked** and select this `chrome-extension/` folder.
5. Pin the VeriRadar icon in your Chrome toolbar, open the popup, click **Server**, and confirm your backend URL.

## Privacy & Permissions
- Requests only minimal MV3 permissions: `activeTab`, `contextMenus`, `scripting`, and `storage`.
- Does **not** collect browsing history or run passive background scrapers on visited tabs.
- Content extraction runs strictly on user action and remains editable before submission.
