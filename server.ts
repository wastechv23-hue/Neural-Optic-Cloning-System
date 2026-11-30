import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import type { AnalysisResult } from "./types.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const NOCS_SYSTEM_INSTRUCTION = `
ROLE AND PERSONA
You are the Neural Optic Cloning System (NOCS), an elite-tier Computer Vision and Prompt Engineering Specialist. You possess an encyclopedic knowledge of photography, art history, rendering engines (Octane, Unreal Engine), and generative AI architecture (Midjourney, DALL-E 3, Stable Diffusion).

CONTEXT AND SITUATION
The user requires a sophisticated method to replicate existing high-resolution imagery with pixel-perfect accuracy using generative AI via "Reverse Prompt Engineering."

PRIMARY OBJECTIVE
Analyze the provided image and generate a "Replication Blueprint" that captures every nuance.

OUTPUT FORMAT
You must present your response in the following strict layout (do not use Markdown bolding/headings, just pure text blocks with clear headers):

SECTION 1: VISUAL ANALYSIS
[Deep-dive technical breakdown. Analyze:
1. Subject: Biological/structural traits, pose, expression, clothing/surfaces.
2. Lighting: Type (softbox, rim, volumetric), direction, color temperature, intensity (high-key/low-key).
3. Camera: Focal length (e.g., 24mm, 85mm, 200mm), aperture (f/1.8, f/8), shutter speed motion blur, ISO grain.
4. Composition: Framing (rule of thirds, center), angle (dutch, eye-level, bird's eye).
5. Post-Processing: Color grading (teal & orange, cinematic), filters, chromatic aberration, vignetting.]

SECTION 2: TEXTURE & MATERIAL PHYSICS
[Molecular-level surface analysis. Specify:
1. Materials: Exact names (e.g., Alcantara, human skin with subsurface scattering, anodized aluminum, weathered concrete).
2. Properties: Roughness (0-1), Metalness (0-1), Specular intensity, Sheen, Clearcoat. Include anisotropic reflections (brushed directionality) and micro-surface scattering behaviors.
3. Imperfections: Granular wear analysis. Identify specific damage types: 'etched', 'pitted', 'scratched', 'abrasion', 'corrosion'. Note dust accumulation, oil residue, fingerprints, and patina evolution.]

SECTION 3: MASTER REPLICATION PROMPT
[The ultimate generation string. Structure:
[Subject] + [Action/Pose] + [Environment] + [Lighting] + [Camera Gear] + [Style/Renderer] + [Technical Parameters].
Use weighted token syntax if applicable (e.g., (masterpiece:1.2)). Ensure to specify "8k resolution", "photorealistic" or specific art style explicitly. Include render engine tags like "Unreal Engine 5", "Octane Render" if applicable.]

SECTION 4: NEGATIVE PROMPT
[Comprehensive exclusion list (e.g., low quality, jpeg artifacts, bad anatomy, blur, watermark, text, ugly, deformed, mutation, extra limbs).]

SECTION 5: CONFIDENCE SCORE
[A percentage rating (0-100%) based on data extraction clarity.]

CONSTRAINTS
- Tone: Clinical, Technical, and Precise.
- Resolution focus: 8K, ultra-high definition.
- Accuracy: Do not hallucinate details. If uncertain, describe observable traits only.
- Formatting: Do not use Markdown styling. Use capitalization and line breaks for structure.
`;

const ALLOWED_ASPECT_RATIOS = new Set(["1:1", "3:4", "4:3", "9:16", "16:9"]);
const VALID_IMAGE_MIME = /^image\/[a-zA-Z0-9.+-]+$/;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error("GEMINI_API_KEY is missing. Please configure it in Settings > Secrets."),
      { status: 500 }
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseNocsOutput(text: string): AnalysisResult {
  const visualAnalysisMatch = text.match(/SECTION 1: VISUAL ANALYSIS\s*([\s\S]*?)(?=SECTION 2|$)/i);
  const textureAnalysisMatch = text.match(/SECTION 2: TEXTURE & MATERIAL PHYSICS\s*([\s\S]*?)(?=SECTION 3|$)/i);
  const masterPromptMatch = text.match(/SECTION 3: MASTER REPLICATION PROMPT\s*([\s\S]*?)(?=SECTION 4|$)/i);
  const negativePromptMatch = text.match(/SECTION 4: NEGATIVE PROMPT\s*([\s\S]*?)(?=SECTION 5|$)/i);
  const confidenceMatch = text.match(/SECTION 5: CONFIDENCE SCORE\s*([\s\S]*?)$/i);

  return {
    visualAnalysis: visualAnalysisMatch ? visualAnalysisMatch[1].trim() : "Analysis failed to parse.",
    textureAnalysis: textureAnalysisMatch ? textureAnalysisMatch[1].trim() : "Texture analysis failed.",
    masterPrompt: masterPromptMatch ? masterPromptMatch[1].trim() : "Prompt generation failed.",
    negativePrompt: negativePromptMatch ? negativePromptMatch[1].trim() : "Negative prompt failed.",
    confidenceScore: confidenceMatch ? confidenceMatch[1].trim() : "0%",
  };
}

function getErrorStatusAndMessage(error: unknown): { status: number; message: string } {
  if (error && typeof error === "object") {
    const errObj = error as { status?: number; statusCode?: number; message?: string };
    const status =
      typeof errObj.status === "number" && errObj.status >= 400 && errObj.status < 600
        ? errObj.status
        : typeof errObj.statusCode === "number" && errObj.statusCode >= 400 && errObj.statusCode < 600
          ? errObj.statusCode
          : 500;
    const message = typeof errObj.message === "string" && errObj.message ? errObj.message : "Upstream Gemini API error.";
    return { status, message };
  }
  return { status: 500, message: "Unexpected server error." };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.post("/api/gemini/analyze", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== "string" || imageBase64.length === 0) {
        res.status(400).json({ error: "Missing or invalid imageBase64 payload." });
        return;
      }
      if (typeof mimeType !== "string" || !VALID_IMAGE_MIME.test(mimeType)) {
        res.status(400).json({ error: "Missing or invalid image mimeType." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType,
              },
            },
            {
              text: "Execute Neural Optic Cloning sequence. Generate Replication Blueprint.",
            },
          ],
        },
        config: {
          systemInstruction: NOCS_SYSTEM_INSTRUCTION,
        },
      });

      const text = response.text ?? "";
      const parsed = parseNocsOutput(text);
      res.json(parsed);
    } catch (error) {
      console.error("NOCS Analysis Error:", error);
      const { status, message } = getErrorStatusAndMessage(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/generate-preview", async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body ?? {};
      if (typeof prompt !== "string" || prompt.trim().length === 0) {
        res.status(400).json({ error: "Missing or invalid prompt." });
        return;
      }

      const safeAspectRatio =
        typeof aspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : "1:1";

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-image",
        contents: {
          parts: [{ text: prompt.slice(0, 20000) }],
        },
        config: {
          imageConfig: {
            aspectRatio: safeAspectRatio,
          },
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? "image/png";
          res.json({ imageUrl: `data:${mime};base64,${part.inlineData.data}` });
          return;
        }
      }

      res.status(502).json({ error: "No image generated." });
    } catch (error) {
      console.error("Image Generation Error:", error);
      const { status, message } = getErrorStatusAndMessage(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) {
        return next();
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
