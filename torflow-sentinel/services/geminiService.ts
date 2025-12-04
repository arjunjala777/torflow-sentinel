import { GoogleGenAI } from "@google/genai";
import { TraceSession } from "../types";

// Initialize Gemini Client
const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        console.warn("Gemini API Key is missing. AI features will be disabled.");
        return null;
    }
    return new GoogleGenAI({ apiKey });
};

export const analyzeTraceWithGemini = async (trace: TraceSession): Promise<string> => {
  const ai = getClient();
  if (!ai) return "AI Analysis Unavailable: API Key missing.";

  const prompt = `
    You are a world-class Cybersecurity Analyst specializing in TOR network traffic, VPN correlation, and deep packet inspection.
    Analyze the following captured trace session for potential security threats, anomalies, or deanonymization attacks.
    
    Trace Target: ${trace.targetQuery}
    Status: ${trace.status}
    Detected Features: ${JSON.stringify(trace.features)}
    Anomalies Detected by Rule Engine: ${JSON.stringify(trace.anomalies)}
    
    Node Path:
    ${trace.nodes.map(n => `- [${n.type}] IP: ${n.ip} (${n.geo.country}), Org: ${n.org} (${n.category}), Latency: ${n.latencyMs}ms`).join('\n')}

    Packet Flow (Bytes):
    ${trace.packets.map(p => `Hop ${p.hopId}: ${p.sizeBytes}b (Entropy: ${p.entropy}, Flags: ${p.flags.join(',')})`).join(' -> ')}

    Provide a concise executive summary formatted in Markdown. 
    Focus on:
    1. **Route Integrity**: Analyze ASN trust. Flag if multiple nodes belong to Cloud Providers (AWS, Google) as this increases correlation attack risk.
    2. **Encapsulation Detection**: Evaluate if packet sizes indicate VPN wrapping or tunneling overhead.
    3. **Packet Timing**: Comment on latency consistency.
    4. **Final Verdict**: Safe or compromised path?
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "You are a succinct, technical security analyst. Use bullet points. Highlight critical risks in bold.",
      }
    });
    
    return response.text || "Analysis failed to generate text.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Error connecting to AI Analysis service.";
  }
};