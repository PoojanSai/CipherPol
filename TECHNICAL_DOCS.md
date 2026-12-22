# Technical Documentation — AI-Powered Multimodal Misinformation Detection and Fact Verification System (VeriRadar)

## 1. System Overview
VeriRadar is a full-stack multimodal misinformation detection and live fact verification platform built with React 19, TypeScript, Tailwind CSS, Express, Google Gemini (`@google/genai` Interactions API with Google Search grounding), Firebase Authentication, Cloud Firestore, and a Manifest V3 Chrome browser extension.

## 2. Four-Stage, Ten-Agent Verification Pipeline
All verifications run server-side and emit live Server-Sent Events (SSE) updates for each of the 10 agents across 4 stages:

1. **Stage 1 — Media Forensics & Metadata Inspection**
   - **Agent 1 (`image_metadata`)**: Magic-byte validation (`JPG`, `PNG`, `WEBP`, `GIF`, `BMP`, `TIFF`), image dimensions, SHA-256 hash, 64-bit structural perceptual fingerprint, EXIF camera/date/GPS inspection, and C2PA provenance marker detection.
   - **Agent 2 (`manipulation_forensics`)**: Lighting coherence, shadow geometry, edge-blending anomalies, and synthetic/compositing indicator synthesis.
2. **Stage 2 — Visual Intelligence & Claim Extraction** *(parallel execution)*
   - **Agent 3 (`visual_intelligence`)**: Object/scene identification, OCR visible text extraction, landmarks, signage, and focal region bounding boxes.
   - **Agent 4 (`nlp_claim_extraction`)**: Factual claim extraction, factual-vs-opinion separation, entities (dates, locations, people, organizations, numerical claims), and sensational framing flags.
3. **Stage 3 — External Research, Historical & Geolocation Investigation** *(parallel execution)*
   - **Agent 5 (`web_research`)**: Live Google Search grounded verification across news agencies, official sources, and independent fact-checkers with reliability ratings and original clickable URLs.
   - **Agent 6 (`historical_image`)**: Checks whether visual details correspond to archival or previously published events being presented out of timeline.
   - **Agent 7 (`geolocation`)**: Cross-checks architectural, linguistic, environmental, and signage clues against claimed locations.
4. **Stage 4 — Cross-Verification, Reasoning & Reporting**
   - **Agent 8 (`cross_verification`)**: Image-to-caption alignment, agreements, contradictions, missing information, and unresolved claims.
   - **Agent 9 (`verdict_scoring`)**: Evidence-Support Score (`0–100`) and primary verdict (`TRUE`, `MISLEADING`, `FALSE`, or `INSUFFICIENT EVIDENCE`).
   - **Agent 10 (`report_assembly`)**: Compiles Sections A–J, agent execution ledger, and export payloads (PDF with embedded image + Markdown).

## 3. Backend API Endpoints (`server.ts`)
- `GET /api/health` — Returns server status and live Gemini availability.
- `POST /api/analyses/start` — Accepts `multipart/form-data` (image + optional caption/url) or `application/json` (caption and/or url). Validates payload, blocks private/loopback URLs, allocates a high-entropy job ID (`vr-<20-hex>`), starts the asynchronous 10-agent pipeline, and responds with HTTP `202` + initial job snapshot.
- `GET /api/analyses/:id/stream` — Server-Sent Events stream emitting `progress`, `completed`, and `failed` events with 15-second keep-alive heartbeats.
- `GET /api/analyses/:id` — Returns current job status and completed report (also used by Chrome Extension "View Full Report" links).
- `POST /api/verify` — Synchronous wrapper returning the completed `VerificationReport` directly.

## 4. Security & Privacy Architecture
- **Server-Side AI Isolation**: `GEMINI_API_KEY` stays strictly in server environment variables; never exposed to browser code.
- **Safe URL Retrieval**: Rejects non-HTTP(S) schemes, embedded credentials, localhost/loopback, link-local metadata endpoints (`169.254.169.254`), and private RFC 1918 / IPv6 ranges (including DNS resolution verification and redirect hops).
- **File Integrity Verification**: Validates file size (`<= 15 MB`) and binary magic bytes before processing.
- **CORS Hardening**: Restricts cross-origin API access to verified `chrome-extension://[a-p]{32}` origins (never wildcard `*`).
- **Firestore Owner Isolation**: `firestore.rules` enforces `request.auth.uid == userId` and verified email on `/users/{userId}` and `/users/{userId}/analyses/{analysisId}`. Guests remain isolated in browser session storage.
- **Account Deletion**: Settings page permanently deletes all `/users/{uid}/analyses/*` records, the `/users/{uid}` profile document, and the Firebase Auth user.

## 5. External Setup Requirements
1. **Gemini API Key**: Configure `GEMINI_API_KEY` in the server environment (AI Studio Secrets / Cloud Run env).
2. **Firebase Authentication Providers**: Google Sign-In is configured via `firebase-applet-config.json`. To enable Email/Password registration and login, turn on **Email/Password** in Firebase Console → Authentication → Sign-in method.
3. **Chrome Extension Installation**: Load the `/chrome-extension/` folder via `chrome://extensions` → Developer mode → **Load unpacked**, then configure the backend origin URL inside the extension popup.
