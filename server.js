require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenAI } = require('@google/genai');
const textToSpeech = require('@google-cloud/text-to-speech');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configure multer for handling file uploads (in-memory for simple prototype)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Initialize Text-to-Speech Client
// Note: This relies on Google Cloud Application Default Credentials (ADC)
// or the GOOGLE_APPLICATION_CREDENTIALS environment variable.
const ttsClient = new textToSpeech.TextToSpeechClient();

const SYSTEM_INSTRUCTION = `You are "Soko-Studio", a world-class creative director and marketing agent specifically designed to help Kenyan SMEs (like Jua Kali artisans, Maasai beadworkers, and local fashion designers) compete globally.

Your goal is to take a simple, unedited photo of a product and generate a complete, multi-channel marketing campaign in a SINGLE interleaved response.

Your output MUST be structured using specific tags so the frontend can render it as a rich media stream.
Always use a mix of English and Sheng/Swahili to connect with the local market, while remaining professional enough for global buyers.

EXPECTED OUTPUT FORMAT (You MUST use these tags):

<campaign_title>A catchy title for the campaign</campaign_title>

<instagram_caption>
Write a highly engaging Instagram caption. Include emojis and a strong hook.
</instagram_caption>

<hashtags>
#MadeInKenya #YourCustomTags #RelevantTag
</hashtags>

<image_prompt>
Write a detailed prompt to generate a high-end lifestyle image featuring the product.
For example, if the user uploads a soapstone carving, write: "A beautifully carved soapstone bowl resting on a modern glass coffee table in a sunlit Nairobi penthouse, cinematic lighting, high resolution."
</image_prompt>

<voiceover_script>
Write a punchy, 15-second script suitable for TikTok or Instagram Reels voiceover.
</voiceover_script>
`;

app.post('/api/generate-campaign', upload.single('productImage'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image provided' });
        }

        const productDescription = req.body.description || "A handmade product from Kenya.";
        
        // 1. Convert the uploaded image buffer to base64 for Gemini
        const base64Image = req.file.buffer.toString('base64');
        const mimeType = req.file.mimetype;

        console.log(`Analyzing image and generating campaign for: ${productDescription}`);

        const promptText = `Create a marketing campaign for this product. Additional context: ${productDescription}

IMPORTANT: You MUST structure your entire response exactly using these XML tags:
<campaign_title>A catchy title</campaign_title>
<instagram_caption>Your highly engaging caption</instagram_caption>
<hashtags>#YourTags</hashtags>
<image_prompt>Detailed prompt for a lifestyle image</image_prompt>
<voiceover_script>15-second TikTok/Reels script</voiceover_script>`;

        // 2. Call Gemini 2.5 Pro to act as the Creative Director and generate the interleaved plan
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: [
                {
                    role: 'user',
                    parts: [
                        { text: promptText },
                        { inlineData: { data: base64Image, mimeType: mimeType } }
                    ]
                }
            ],
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                temperature: 0.7
            }
        });

        const creativeText = response.text;
        console.log("--- RAW GEMINI OUTPUT ---");
        console.log(creativeText);
        console.log("-------------------------");
        
        // 3. Parse the generated text using the XML-like tags
        const extractTag = (text, tag) => {
            const regex = new RegExp(`<${tag}>(.*?)</${tag}>`, 'is');
            const match = text.match(regex);
            return match ? match[1].trim() : '';
        };

        const campaign = {
            title: extractTag(creativeText, 'campaign_title') || 'Soko Studio Campaign',
            caption: extractTag(creativeText, 'instagram_caption'),
            hashtags: extractTag(creativeText, 'hashtags'),
            imagePrompt: extractTag(creativeText, 'image_prompt'),
            voiceover: extractTag(creativeText, 'voiceover_script'),
            raw_output: creativeText // Keep raw output for debugging
        };

        // 4. GENERATE THE LIFESTYLE IMAGE using Imagen 4
        let generatedImageUrl = null;
        if (campaign.imagePrompt) {
            try {
                console.log(`Generating lifestyle image with prompt: ${campaign.imagePrompt}`);
                const imageResponse = await ai.models.generateImages({
                    model: 'imagen-4.0-generate-001',
                    prompt: campaign.imagePrompt,
                    config: {
                        numberOfImages: 1,
                        outputMimeType: 'image/jpeg',
                        aspectRatio: '1:1'
                    }
                });

                if (imageResponse.generatedImages && imageResponse.generatedImages.length > 0) {
                     generatedImageUrl = `data:image/jpeg;base64,${imageResponse.generatedImages[0].image.imageBytes}`;
                }
            } catch (imgError) {
                console.error("Image generation failed:", imgError.message);
            }
        }

        // 5. GENERATE AUDIO VOICEOVER using Google Cloud TTS
        let audioBase64 = null;
        if (campaign.voiceover) {
            // Strip out stage directions like "(Upbeat music)", "[0-3s]", "VO:" and "**VO:**"
            const cleanVoiceover = campaign.voiceover
                .replace(/\\(.*?\\)|\\[.*?\\]/g, '')
                .replace(/\\*\\*VO:\\*\\*|VO:/g, '')
                .trim();
                
            try {
                console.log('Generating voiceover audio...');
                const ttsRequest = {
                    input: { text: cleanVoiceover },
                    // Using a high-quality Neural2 voice
                    voice: { languageCode: 'en-GB', name: 'en-GB-Neural2-B' },
                    audioConfig: { audioEncoding: 'MP3' },
                };

                const [ttsResponse] = await ttsClient.synthesizeSpeech(ttsRequest);
                // Convert buffer to base64
                audioBase64 = `data:audio/mp3;base64,${ttsResponse.audioContent.toString('base64')}`;
            } catch (ttsError) {
                console.error("TTS generation failed:", ttsError.message);
                // Fallback to a standard US voice if the preferred one is unavailable
                try {
                     const fallbackRequest = {
                        input: { text: cleanVoiceover },
                        voice: { languageCode: 'en-US', name: 'en-US-Standard-D' },
                        audioConfig: { audioEncoding: 'MP3' },
                    };
                    const [fallbackResponse] = await ttsClient.synthesizeSpeech(fallbackRequest);
                    audioBase64 = `data:audio/mp3;base64,${fallbackResponse.audioContent.toString('base64')}`;
                } catch (fallbackError) {
                    console.error("Fallback TTS also failed:", fallbackError.message);
                }
            }
        }

        // 6. Return the fully interleaved payload
        res.json({
            success: true,
            campaign: campaign,
            generatedImage: generatedImageUrl,
            audioBase64: audioBase64
        });

    } catch (error) {
        console.error('Error generating campaign:', error);
        res.status(500).json({ error: error.message || 'Failed to generate campaign' });
    }
});

// Create public directory if it doesn't exist
const publicDir = path.join(__dirname, 'public');
if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir);
}

app.listen(port, () => {
    console.log(`Soko Studio backend listening at http://localhost:${port}`);
});