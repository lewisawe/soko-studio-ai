# Soko Studio ✍️

**AI Creative Director for Kenyan Artisans**

Soko Studio is a next-generation multimodal agent built for the **Gemini Live Agent Challenge (Creative Storyteller Track)**. It elevates local Kenyan artistry (Jua Kali, Maasai beadwork, soapstone carving) for the global stage by transforming raw product photos into complete, high-end marketing campaigns in a single interleaved output stream.

## ✨ Features

- **Visual Product Analysis**: Uses Gemini 2.5 Pro to "see" and understand the craftsmanship and cultural heritage in raw product photos.
- **Creative Strategy**: Generates catchy campaign titles, engaging Instagram captions (mixed English/Sheng), and optimized hashtags.
- **Visual Synthesis**: Automatically generates high-end lifestyle photography using **Imagen 4** based on the product's context.
- **Audio Voiceover**: Synthesizes a punchy voiceover script using **Google Cloud Text-to-Speech** (optimized for TikTok/Reels) with high-quality neural voices.
- **Luxury Editorial UI**: A premium, mobile-responsive dashboard designed with high-end typography and smooth animations.

## 🏗️ Architecture

```mermaid
graph TD
    %% Styling
    classDef user fill:#f9fafb,stroke:#cbd5e1,stroke-width:2px,color:#0f172a
    classDef backend fill:#e0f2fe,stroke:#3b82f6,stroke-width:2px,color:#0f172a
    classDef ai fill:#fef08a,stroke:#f59e0b,stroke-width:2px,color:#0f172a
    classDef gcp fill:#dcfce7,stroke:#0ea5e9,stroke-width:2px,color:#0f172a

    %% Nodes
    User(("👤 User
(Browser)")):::user
    UI["💻 Frontend UI
(HTML/JS)"]:::user
    API{"⚙️ Express.js Backend
(Google Cloud Run)"}:::backend
    
    Gemini["🧠 Gemini 2.5 Pro
(Multimodal & Reasoning)"]:::ai
    Imagen["🖼️ Imagen 4
(Visual Synthesis)"]:::ai
    TTS["🎙️ Cloud Text-to-Speech
(Audio Synthesis)"]:::gcp

    %% Flow
    User -- "Uploads Raw Photo
+ Context" --> UI
    UI -- "Multipart POST
/api/generate-campaign" --> API
    
    API -- "1. Sends Image (Base64)
+ System Instructions" --> Gemini
    Gemini -- "Returns XML-structured
Campaign & Prompts" --> API
    
    API -- "2. Sends Image Prompt" --> Imagen
    Imagen -- "Returns Lifestyle Image
(Base64)" --> API
    
    API -- "3. Sends Cleaned
Voiceover Script" --> TTS
    TTS -- "Returns MP3 Audio
(Base64)" --> API
    
    API -- "4. Returns Interleaved
JSON Payload" --> UI
    UI -- "Renders Campaign Spread
& Audio Player" --> User
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- A Google Cloud Project with the following APIs enabled:
  - Cloud Run
  - Cloud Build
  - Text-to-Speech API
  - Vertex AI API (for Gemini and Imagen)
- A Gemini API Key from [Google AI Studio](https://aistudio.google.com/)

### Installation

1. Clone the repository and navigate to the project folder:
   ```bash
   cd sokostudio
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Setup environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add your `GEMINI_API_KEY`.

4. Run locally:
   ```bash
   npm start
   ```
   Open `http://localhost:8080` in your browser.

### Deployment

To deploy to Google Cloud Run automatically, ensure you have the `gcloud` CLI authenticated and run:
```bash
./deploy.sh
```

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **AI Models**: Gemini 2.5 Pro (Text/Vision), Imagen 4 (Image Gen)
- **Cloud Services**: Google Cloud Run, Google Cloud Text-to-Speech
- **Frontend**: Vanilla HTML5, Modern CSS (OKLCH, fluid typography), JavaScript (ES6+)

---
Built for the **Gemini Live Agent Challenge** | #GeminiLiveAgentChallenge
