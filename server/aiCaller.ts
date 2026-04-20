import { GoogleGenerativeAI } from '@google/generative-ai';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function callGemini(systemPrompt: string, userPrompt: string, retries = 10): Promise<string> {
  const apiKey = process.env.DAPP_AI_API_KEY || '';
  
  if (!apiKey || apiKey === "your_openai_api_key_here") {
    throw new Error("AI service not configured. Please add valid DAPP_AI_API_KEY to .env.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 8192,
    }
  }, { apiVersion: 'v1beta' });
  
  for (let i = 0; i < retries; i++) {
    try {
      const result = await model.generateContent(userPrompt);
      const response = await result.response;
      return response.text();
    } catch (err: any) {
      // Handle 429 Too Many Requests (Rate Limits)
      if (err.status === 429 && i < retries - 1) {
        let waitTime = (Math.pow(2, i) * 2000) + (Math.random() * 2000); // Exponential backoff: 2s, 4s, 8s...
        
        // Try to extract retryDelay from Gemini error details
        try {
          const details = err.response?.error?.details || err.details;
          const retryInfo = details?.find((d: any) => d['@type']?.includes('RetryInfo'));
          if (retryInfo?.retryDelay) {
            const seconds = parseInt(retryInfo.retryDelay);
            if (!isNaN(seconds)) {
              waitTime = (seconds + 1) * 1000;
              console.warn(`[callGemini] Gemini requested wait: ${retryInfo.retryDelay}. Waiting ${waitTime}ms...`);
            }
          }
        } catch (e) {
          // ignore parsing error, use default backoff
        }

        console.warn(`[callGemini] 429 Too Many Requests. Retrying in ${Math.round(waitTime/1000)}s (Attempt ${i + 1}/${retries})...`);
        await sleep(waitTime);
        continue;
      }
      
      // If it's a 503 Service Unavailable, also retry
      if (err.status === 503 && i < retries - 1) {
        console.warn(`[callGemini] 503 Service Unavailable. Retrying in 4 seconds (Attempt ${i + 1}/${retries})...`);
        await sleep(4000);
        continue;
      }

      console.error(`[callGemini] API Error:`, err);
      throw err;
    }
  }
  
  throw new Error("Max AI retries reached due to rate limiting. Please wait a minute and try again.");
}
