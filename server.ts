import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const BACKEND_URL = process.env.BACKEND_URL || "http://192.168.100.136:8000";

  const proxyToBackend = async (req: express.Request, res: express.Response) => {
    console.log("Proxying request:", req.method, req.originalUrl);
    try {
      const url = `${BACKEND_URL}${req.originalUrl}`;
      const headers: Record<string, string> = {};
      const contentType = req.headers['content-type'] || '';
      
      // Copy incoming headers (excluding hop-by-hop headers to prevent fetch errors in Node/undici)
      const hopByHopHeaders = ['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade'];
      for (const [key, value] of Object.entries(req.headers)) {
        if (value && typeof value === 'string') {
          const lowerKey = key.toLowerCase();
          if (!hopByHopHeaders.includes(lowerKey)) {
            if (lowerKey === 'content-length' && !contentType.includes('multipart/form-data')) {
              continue;
            }
            headers[key] = value;
          }
        }
      }
      
      // Override Host header
      headers['host'] = new URL(BACKEND_URL).host;

      const fetchOptions: any = {
        method: req.method,
        headers,
      };

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        if (contentType.includes('multipart/form-data')) {
          fetchOptions.body = req;
          fetchOptions.duplex = 'half';
        } else if (contentType.includes('application/json')) {
          fetchOptions.body = JSON.stringify(req.body);
          fetchOptions.headers['content-length'] = Buffer.byteLength(fetchOptions.body).toString();
        } else if (contentType.includes('application/x-www-form-urlencoded')) {
          if (typeof req.body === 'object') {
            const params = new URLSearchParams();
            for (const [key, value] of Object.entries(req.body)) {
              params.append(key, String(value));
            }
            fetchOptions.body = params.toString();
            fetchOptions.headers['content-length'] = Buffer.byteLength(fetchOptions.body).toString();
          } else {
            fetchOptions.body = req.body;
          }
        } else {
          fetchOptions.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
        }
      }

      const response = await fetch(url, fetchOptions);
      res.status(response.status);

      response.headers.forEach((value, key) => {
        if (key.toLowerCase() !== 'content-encoding' && key.toLowerCase() !== 'transfer-encoding' && key.toLowerCase() !== 'content-length') {
          res.setHeader(key, value);
        }
      });

      const body = await response.arrayBuffer();
      res.send(Buffer.from(body));
    } catch (error) {
      console.error("Proxy Error for:", req.method, req.originalUrl, error);
      res.status(500).json({ error: "Backend proxy request failed" });
    }
  };

  app.all(["/api/auth", "/api/auth/*"], proxyToBackend);
  app.all(["/api/users", "/api/users/*"], proxyToBackend);
  app.all(["/api/clients", "/api/clients/*"], proxyToBackend);
  app.all(["/api/audits", "/api/audits/*"], proxyToBackend);
  app.all(["/api/admin", "/api/admin/*"], proxyToBackend);
  app.all(["/api/roles", "/api/roles/*"], proxyToBackend);
  app.all(["/api/installation-library", "/api/installation-library/*"], proxyToBackend);

  // API Route for Gemini Extraction
  app.post("/api/extract", async (req, res) => {
    try {
      const { input } = req.body;
      
      const prompt = `
        Extract housing inspection information from the following input. 
        The input might be an image of a document or a text description.
        Map the extracted information to the provided JSON schema.
        If a field is not found, leave it blank.
        Language of input is likely Dutch.
      `;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          algemeen: {
            type: Type.OBJECT,
            properties: {
              woning: {
                type: Type.OBJECT,
                properties: {
                  bouwfase: { type: Type.STRING },
                  opname: { type: Type.STRING },
                  adres: { type: Type.STRING },
                  gebouwtype: { type: Type.STRING },
                  subtype: { type: Type.STRING },
                  ligging: { type: Type.STRING },
                  daktype: { type: Type.STRING },
                  gebouwhoogte: { type: Type.STRING },
                  postcode: { type: Type.STRING },
                  pandId: { type: Type.STRING },
                  vboId: { type: Type.STRING },
                  plaats: { type: Type.STRING },
                  wijk: { type: Type.STRING },
                  gemeent: { type: Type.STRING },
                  bron: { type: Type.STRING },
                }
              },
              bewoner: {
                type: Type.OBJECT,
                properties: {
                  persoon: { type: Type.STRING },
                  telefoon: { type: Type.STRING },
                  email: { type: Type.STRING },
                }
              },
              inspector: {
                type: Type.OBJECT,
                properties: {
                  adviseur: { type: Type.STRING },
                  opnamedatum: { type: Type.STRING },
                }
              }
            }
          }
        }
      };

      const contents = typeof input === 'string' 
        ? input 
        : { parts: [{ inlineData: input }, { text: prompt }] };

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents as any,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema as any,
          systemInstruction: "You are an expert EPA inspector assistant. Extract data accurately."
        },
      });

      res.json(JSON.parse(response.text || '{}'));
    } catch (error) {
      console.error("Gemini Extraction Error:", error);
      res.status(500).json({ error: "Failed to extract data" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use('/mepa-admin', express.static(distPath));
    app.get('/mepa-admin*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
