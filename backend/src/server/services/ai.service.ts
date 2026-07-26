import "server-only";
import { createLogger } from "@/lib/utils/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";

const log = createLogger("AiService");

export interface AiComplaintAnalysis {
  provider: string;
  summary: string;
  category: string;
  subcategory: string;
  priority: string;
  severity: string;
  department: string;
  confidence: number;
  processingTime: number;
}

/**
 * AiService
 * 
 * Integrates with Google Gemini AI to analyze complaints and images.
 */
export class AiService {
  /**
   * Analyzes a complaint description and optional images to return structured categorization.
   */
  async analyzeComplaint(title: string, description: string, imageUrls: string[] = []): Promise<AiComplaintAnalysis> {
    log.info("Analyzing complaint via AI...", { title, hasImages: imageUrls.length > 0 });
    
    const startTime = Date.now();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      log.warn("GEMINI_API_KEY is not set. Falling back to Mock AI.");
      await new Promise(resolve => setTimeout(resolve, 800));
      return {
        provider: "mock-ai",
        summary: "User reported an issue extracted by Mock AI (Fallback).",
        category: "roads",
        subcategory: "pothole",
        priority: "high",
        severity: "critical",
        department: "Public Works",
        confidence: 0.92,
        processingTime: Date.now() - startTime,
      };
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `
You are a highly capable City Municipal AI Assistant.
Analyze the following citizen complaint.

Title: ${title}
Description: ${description}

Categorize the complaint and return a strictly formatted JSON response.
Do not use markdown blocks. Return ONLY raw JSON.

Schema:
{
  "summary": "string (A 1-2 sentence concise summary)",
  "category": "string (one of: roads, electricity, sanitation, water, other)",
  "subcategory": "string (specific issue, e.g., pothole, street light)",
  "priority": "string (low, medium, high, critical)",
  "severity": "string (minor, moderate, severe)",
  "department": "string (which department should handle this)",
  "confidence": "number (0.0 to 1.0 representing your confidence in this analysis)"
}
`;

      const parts: any[] = [{ text: prompt }];

      // Fetch and encode images if provided
      for (const url of imageUrls) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const mimeType = response.headers.get("content-type") || "image/jpeg";
            
            parts.push({
              inlineData: {
                data: buffer.toString("base64"),
                mimeType,
              }
            });
          }
        } catch (imgErr) {
          log.error("Failed to fetch image for AI analysis", { url, error: imgErr });
        }
      }

      const result = await model.generateContent({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
        }
      });

      const responseText = result.response.text();
      const parsed = JSON.parse(responseText);

      return {
        provider: "gemini",
        summary: parsed.summary || "Summary not provided.",
        category: parsed.category || "other",
        subcategory: parsed.subcategory || "unknown",
        priority: parsed.priority || "medium",
        severity: parsed.severity || "moderate",
        department: parsed.department || "General",
        confidence: parsed.confidence || 0.5,
        processingTime: Date.now() - startTime,
      };

    } catch (error) {
      log.error("Gemini AI Analysis Failed. Falling back to Mock.", { error });
      return {
        provider: "mock-ai-fallback",
        summary: "Error during AI analysis.",
        category: "other",
        subcategory: "unknown",
        priority: "medium",
        severity: "moderate",
        department: "General Helpdesk",
        confidence: 0.0,
        processingTime: Date.now() - startTime,
      };
    }
  }
}

export const aiService = new AiService();
