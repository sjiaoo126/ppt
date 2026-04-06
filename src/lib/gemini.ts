import { GoogleGenAI, Type } from "@google/genai";
import { StyleProfile } from "./pptxReader";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface SlideContent {
  title: string;
  content: string[];
}

export interface PresentationData {
  title: string;
  slides: SlideContent[];
  style?: StyleProfile;
}

export const analyzePPTStyle = async (profile: StyleProfile) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following visual style profile extracted from a PowerPoint presentation. 
    Describe the design aesthetic, color palette, and layout strategy. 
    Ignore any mention of specific text content.
    
    Style Data:
    ${JSON.stringify(profile, null, 2)}`,
    config: {
      temperature: 0.4,
    },
  });

  return response.text;
};

export const imitatePPT = async (text: string, style: StyleProfile): Promise<PresentationData> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Based on the following extracted presentation content, create a new presentation that "imitates" or "clones" it. 
    Maintain the same core message and structure, but polish the language and ensure it fits a professional presentation format.
    
    Extracted Content:
    ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          slides: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["title", "content"]
            }
          }
        },
        required: ["title", "slides"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text || "{}");
    return { ...data, style };
  } catch (e) {
    console.error("Failed to parse Gemini response as JSON", e);
    throw new Error("Invalid response format from AI");
  }
};

export const generatePPTStructure = async (prompt: string, style?: StyleProfile): Promise<PresentationData> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a structured outline for a PowerPoint presentation based on this request: "${prompt}".
    Return the data in a JSON format with a title and an array of slides, where each slide has a title and a list of bullet points.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          slides: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["title", "content"]
            }
          }
        },
        required: ["title", "slides"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text || "{}");
    return { ...data, style };
  } catch (e) {
    console.error("Failed to parse Gemini response as JSON", e);
    throw new Error("Invalid response format from AI");
  }
};
