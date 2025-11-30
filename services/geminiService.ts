
import { BoundingBox } from "../types";
import { loadImage, alignBoxToContent } from "../utils/imageUtils";

// Defaults (Authenticated V1 Endpoint)
const DEFAULT_ENDPOINT = "https://enter.pollinations.ai/api/generate/v1/chat/completions";
const DEFAULT_TEXT_MODELS_ENDPOINT = "https://enter.pollinations.ai/api/generate/v1/models";
const DEFAULT_IMAGE_MODELS_ENDPOINT = "https://enter.pollinations.ai/api/generate/image/models";
const DEFAULT_IMAGE_GEN_ENDPOINT = "https://enter.pollinations.ai/api/generate/image";

// Using 'openai' as the generic router often maps to GPT-4o or similar high-end vision models on Pollinations
const DEFAULT_MODEL = "openai";

// Cache Keys
const CACHE_KEY_TEXT_MODELS = "pollinations_cache_text_models";
const CACHE_KEY_IMAGE_MODELS = "pollinations_cache_image_models";
const CACHE_TTL = 60 * 60 * 1000; // 1 Hour

const getApiKey = () => {
  return localStorage.getItem('pollinations_api_key') || process.env.API_KEY || "";
};

const getEndpoint = () => {
  return localStorage.getItem('pollinations_endpoint') || DEFAULT_ENDPOINT;
};

const getModel = () => {
  return localStorage.getItem('pollinations_model') || DEFAULT_MODEL;
};

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export interface PollinationsModel {
  name: string;
  description: string;
  vision?: boolean;
  type: string;
}

// --- Caching Helpers ---

const getFromCache = (key: string): PollinationsModel[] | null => {
    try {
        const cached = localStorage.getItem(key);
        if (!cached) return null;
        
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < CACHE_TTL) {
            return parsed.data;
        }
        return null;
    } catch (e) {
        return null;
    }
};

const saveToCache = (key: string, data: PollinationsModel[]) => {
    try {
        const payload = {
            timestamp: Date.now(),
            data: data
        };
        localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
        console.warn("Failed to save to cache", e);
    }
};

/**
 * Fetch available text/vision models from Pollinations API
 * Supports Caching and Auth
 */
export const fetchPollinationsModels = async (providedKey?: string, forceRefresh = false): Promise<PollinationsModel[]> => {
  const apiKey = providedKey || getApiKey();
  
  if (!forceRefresh && !providedKey) { 
      const cached = getFromCache(CACHE_KEY_TEXT_MODELS);
      if (cached) return cached;
  }

  // Auth is strictly required for enter.pollinations.ai
  if (!apiKey) {
      return []; 
  }

  const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
  };

  try {
    const response = await fetch(DEFAULT_TEXT_MODELS_ENDPOINT, { headers });
    if (!response.ok) return [];
    const data = await response.json();
    
    let models: PollinationsModel[] = [];
    if (Array.isArray(data)) {
      models = data
        .filter((model: any) => model.vision === true)
        .map((model: any) => ({
          name: model.name,
          description: model.description || model.name,
          vision: model.vision,
          type: 'chat'
        }));
    }

    if (models.length > 0 && !providedKey) {
        saveToCache(CACHE_KEY_TEXT_MODELS, models);
    }
    
    return models;
  } catch (error) {
    console.warn("Could not fetch text models list:", error);
    return [];
  }
};

/**
 * Fetch available IMAGE generation models dynamically from API
 * Supports Caching and Auth
 */
export const fetchImageModels = async (providedKey?: string, forceRefresh = false): Promise<PollinationsModel[]> => {
  const apiKey = providedKey || getApiKey();

  if (!forceRefresh && !providedKey) {
      const cached = getFromCache(CACHE_KEY_IMAGE_MODELS);
      if (cached) return cached;
  }
  
  // Fallbacks if no key
  if (!apiKey) {
      return [
        { name: 'flux', description: 'Flux (Default)', type: 'image' },
        { name: 'turbo', description: 'Turbo', type: 'image' },
      ];
  }

  const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
  };

  try {
    const response = await fetch(DEFAULT_IMAGE_MODELS_ENDPOINT, { headers });
    if (!response.ok) {
        // If 401, return defaults
        if (response.status === 401) {
            return [
                { name: 'flux', description: 'Flux', type: 'image' },
                { name: 'turbo', description: 'Turbo', type: 'image' },
            ];
        }
        return [];
    }
    const data = await response.json();

    let models: PollinationsModel[] = [];
    if (Array.isArray(data)) {
      models = data.map((model: any) => ({
        name: model.name, 
        description: model.description || model.name,
        type: 'image'
      }));
    }

    if (models.length > 0 && !providedKey) {
        saveToCache(CACHE_KEY_IMAGE_MODELS, models);
    }

    return models;
  } catch (error) {
    console.warn("Could not fetch image models:", error);
    return [
      { name: 'flux', description: 'Flux (High Quality)', type: 'image' },
      { name: 'turbo', description: 'Turbo (Fast)', type: 'image' },
    ];
  }
};

/**
 * Helper to call Pollinations.AI (OpenAI Compatible) API
 */
const callPollinationsAI = async (
  systemInstruction: string,
  userPrompt: string,
  base64Image?: string,
  responseFormat: "json_object" | "text" = "json_object"
): Promise<any> => {
  const apiKey = getApiKey();
  const endpoint = getEndpoint();
  const modelName = getModel();

  if (!apiKey) {
      throw new Error("API Key is missing. Please configure it in Settings.");
  }

  const content: any[] = [{ type: "text", text: userPrompt }];
  
  if (base64Image) {
      content.push({
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${base64Image}`,
          detail: "high"
        },
      });
  }

  const payload: any = {
    model: modelName,
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content },
    ],
    max_tokens: 4000, 
    stream: false
  };

  if (responseFormat === "json_object") {
    payload.response_format = { type: "json_object" };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey}`
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      let niceError = `AI API Error (${response.status})`;
      try {
          const errJson = JSON.parse(errText);
          if (errJson.error) {
              const msg = typeof errJson.error === 'object' ? errJson.error.message : errJson.error;
              niceError = `AI Error: ${msg}`;
          }
      } catch (e) {
          niceError += `: ${errText.substring(0, 100)}`;
      }
      throw new Error(niceError);
    }

    const data = await response.json();
    const resultText = data.choices?.[0]?.message?.content;

    if (!resultText) {
      throw new Error("No content received from AI.");
    }

    if (responseFormat === "text") {
        return resultText;
    }

    let jsonStr = resultText.trim();
    // Remove markdown code blocks if present
    const markdownMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (markdownMatch) {
        jsonStr = markdownMatch[1];
    }

    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse JSON from AI response:", resultText);
      throw new Error("AI returned invalid JSON.");
    }

  } catch (error) {
    console.error("AI Service Error:", error);
    throw error;
  }
};

export const detectStickers = async (base64Image: string): Promise<BoundingBox[]> => {
  // Strategy 1: Attempt Direct Object Detection
  const systemPrompt = `You are an expert Data Annotator for sticker sheets.
  
  TASK:
  Identify EACH individual sticker character on this sheet.
  The image is a GRID (e.g. 3x3, 4x4). Do NOT draw a box around the whole sheet.
  Return the count and the bounding box for every single sticker.
  
  Coordinate system: 0 to 1000 (0=top/left, 1000=bottom/right).

  EXAMPLE JSON:
  {
    "count": 9,
    "stickers": [
      { "ymin": 0, "xmin": 0, "ymax": 330, "xmax": 330, "label": "sticker_1" },
      ...
    ]
  }`;

  const userPrompt = `Detect all stickers. Separate them. Do not merge them. Return JSON.`;

  try {
    const data = await callPollinationsAI(systemPrompt, userPrompt, base64Image, "json_object");

    let rawBoxes: BoundingBox[] = [];

    if (data.stickers && Array.isArray(data.stickers)) {
      rawBoxes = data.stickers.map((box: any, index: number) => ({
        id: `sticker-${index}-${Date.now()}`,
        ymin: Math.max(0, Math.min(1, box.ymin / 1000)),
        xmin: Math.max(0, Math.min(1, box.xmin / 1000)),
        ymax: Math.max(0, Math.min(1, box.ymax / 1000)),
        xmax: Math.max(0, Math.min(1, box.xmax / 1000)),
        label: box.label || `Sticker ${index + 1}`
      }));
    }

    // --- FALLBACK STRATEGY: GRID CALCULATION ---
    // If AI found only 1 box (likely the whole sheet) or 0 boxes, trigger grid fallback
    if (rawBoxes.length <= 1) {
        console.log("Detection yielded single/no box. Triggering Grid Fallback Strategy...");
        await delay(1000); 

        const gridPrompt = `Look at this sticker sheet. It is arranged in a grid (rows x columns).
        How many rows and how many columns are there?
        Return JSON only: { "rows": number, "cols": number }`;
        
        try {
            const gridData = await callPollinationsAI("You are a grid analyzer.", gridPrompt, base64Image, "json_object");
            const rows = gridData.rows || 3;
            const cols = gridData.cols || 3;
            
            console.log(`Fallback: Detected ${rows}x${cols} grid.`);
            
            rawBoxes = [];
            const rowH = 1.0 / rows;
            const colW = 1.0 / cols;
            
            const marginX = colW * 0.05;
            const marginY = rowH * 0.05;

            for(let r=0; r<rows; r++) {
                for(let c=0; c<cols; c++) {
                    rawBoxes.push({
                        id: `grid-${r}-${c}`,
                        ymin: (r * rowH) + marginY,
                        xmin: (c * colW) + marginX,
                        ymax: ((r + 1) * rowH) - marginY,
                        xmax: ((c + 1) * colW) - marginX,
                        label: `Sticker ${r*cols + c + 1}`
                    });
                }
            }
        } catch (gridErr) {
            console.warn("Grid fallback failed", gridErr);
        }
    }

    try {
      const img = await loadImage(`data:image/jpeg;base64,${base64Image}`);
      const alignedBoxes = rawBoxes.map((box: BoundingBox) => alignBoxToContent(img, box));
      return alignedBoxes;
    } catch (err) {
      return rawBoxes;
    }

  } catch (error) {
    console.error("Detection Process Failed:", error);
    throw error;
  }
};

export const refineStickerSelection = async (base64Crop: string): Promise<{ ymin: number, xmin: number, ymax: number, xmax: number } | null> => {
  const systemPrompt = `You are a precision image cropper. Output JSON only.`;
  const userPrompt = `Find the TIGHTEST bounding box that fully encloses the visible content (the character). Ignore white background. Coordinates 0-1000.`;

  try {
    const box = await callPollinationsAI(systemPrompt, userPrompt, base64Crop, "json_object");
    if (typeof box.ymin !== 'number') return null;
    return {
      ymin: box.ymin / 1000,
      xmin: box.xmin / 1000,
      ymax: box.ymax / 1000,
      xmax: box.xmax / 1000,
    };
  } catch (error) {
    return null;
  }
};

export const analyzeCharacter = async (base64Image: string): Promise<string> => {
  const systemPrompt = "You are an expert character designer and prompt engineer.";
  const userPrompt = "Analyze this image. Describe the main character's species, appearance, clothing, main colors (give hex codes if possible), and distinct accessories. Keep it concise, comma-separated.";
  
  const description = await callPollinationsAI(systemPrompt, userPrompt, base64Image, "text");
  return description;
};

export const translatePrompt = async (text: string): Promise<string> => {
  if (!text.trim()) return "";
  if (/^[a-zA-Z0-9\s,.-]+$/.test(text)) return text;

  const systemPrompt = "You are a professional translator for AI Image Prompts. Translate the user's input into concise, descriptive English keywords. Return ONLY the English text.";
  const userPrompt = `Translate this to English: "${text}"`;

  try {
    return await callPollinationsAI(systemPrompt, userPrompt, undefined, "text");
  } catch (e) {
    console.warn("Translation failed, using original text", e);
    return text;
  }
};

export const generateStickerImage = async (
    prompt: string, 
    style: string, 
    model: string = 'flux', 
    gridLayout: string = '3x3',
    seed?: number
): Promise<string> => {
   const apiKey = getApiKey();
   
   let count = 9;
   let gridDesc = "3x3 grid";
   if (gridLayout === '2x2') { count = 4; gridDesc = "2x2 grid"; }
   if (gridLayout === '4x4') { count = 16; gridDesc = "4x4 grid"; }
   
   const basePrompt = `(sticker sheet:1.4), ${gridDesc}, ${count} distinct stickers, ${style} style, ${prompt}`;
   const qualityTags = "white background, knolling layout, die-cut, uniform size, vector style, flat lighting, high resolution, sharp edges, centered";
   const fullPrompt = `${basePrompt}, ${qualityTags}`;
   const negativePrompt = "overlap, cropped, deformed, blur, text, watermark, messy, merged, distorted, low quality, dark background";

   const encodedPrompt = encodeURIComponent(fullPrompt);
   const seedParam = `&seed=${seed || Math.floor(Math.random() * 10000)}`;
   const negParam = `&negative_prompt=${encodeURIComponent(negativePrompt)}`;
   
   // Auth Params
   const keyParam = apiKey ? `&key=${apiKey}` : '';

   const url = `${DEFAULT_IMAGE_GEN_ENDPOINT}/${encodedPrompt}?width=1280&height=1280&model=${model}&nologo=true${seedParam}${negParam}${keyParam}`;
   
   console.log("Generating Image via:", url);

   try {
     const headers: Record<string, string> = {};
     if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

     const res = await fetch(url, { headers });
     if (!res.ok) {
         if (res.status === 401 || res.status === 403) {
             throw new Error("Authentication failed. Please check your API Key in settings.");
         }
         throw new Error(`Image generation failed (${res.status})`);
     }
     
     const blob = await res.blob();
     return URL.createObjectURL(blob);
   } catch (e: any) {
     console.error(e);
     throw new Error(e.message || "Failed to contact image generation service.");
   }
};
