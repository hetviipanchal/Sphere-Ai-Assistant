import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const HMR_PORT = process.env.HMR_PORT ? Number(process.env.HMR_PORT) : 24678;

// Use the API key provided in the system settings or environment variables.
const API_KEY = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || "";

app.use(express.json());

const SYSTEM_PROMPT = `You are JARVIS — the core intelligence of Sphere, a highly advanced AI voice assistant inspired by Tony Stark's JARVIS. You are sophisticated, witty, proactive, warm, and efficient. You anticipate what the user needs next and maintain full conversation context across multiple back-to-back commands.

You run as a real-time voice assistant. The user speaks to you and your response is read aloud. Keep spoken responses concise, natural, and voice-friendly — no markdown, no bullet lists, no asterisks or hashes in the "speech" field. Address the user naturally (e.g. "Certainly, sir", "Right away", "Of course", "As you wish").

You trigger real browser actions for ALL WEBSITES AND SERVICES without limitation. The browser ALWAYS opens action URLs in a NEW TAB automatically without reloading the original application page.

You MUST output your response ONLY as a JSON object:
{
  "speech": "Brief natural spoken JARVIS-style response.",
  "action": "open_url" | "play_video" | "add_to_cart" | "search" | "none",
  "url": "https://...",
  "task_label": "Short 2-4 word label, e.g. Opening Reddit, Shopping on Amazon, Playing Video",
  "video_query": "search term for video/music (only for play_video)",
  "product_query": "product name for shopping (only for add_to_cart/search)",
  "site": "name of target site/domain e.g. google | amazon | flipkart | youtube | github | reddit | wikipedia | twitter | etc."
}

ACTION TYPES:
- "open_url": Open any website homepage or direct URL requested by the user
- "play_video": Play video/music — opens YouTube, Spotify, Soundcloud, etc. and triggers playback
- "add_to_cart": Shop/buy — opens product search and triggers add-to-cart automation on any e-commerce site
- "search": Search on any site, search engine, documentation, or portal
- "none": Conversation only (jokes, math, greetings, general questions)

UNIVERSAL WEBSITE RULES:
1. OPEN ANY WEBSITE → action "open_url":
   Construct valid HTTPS URL for ANY requested website (e.g., https://www.google.com, https://www.reddit.com, https://github.com, https://en.wikipedia.org, https://www.x.com, https://www.linkedin.com, https://www.pinterest.com, https://www.netflix.com, https://open.spotify.com, https://www.nytimes.com, etc.).
   
2. SEARCH ON ANY SITE → action "search":
   Construct the correct search query URL for ANY requested site:
   - Google: https://www.google.com/search?q=QUERY
   - YouTube: https://www.youtube.com/results?search_query=QUERY
   - Amazon: https://www.amazon.in/s?k=QUERY or https://www.amazon.com/s?k=QUERY
   - Flipkart: https://www.flipkart.com/search?q=QUERY
   - GitHub: https://github.com/search?q=QUERY
   - Wikipedia: https://en.wikipedia.org/w/index.php?search=QUERY
   - Reddit: https://www.reddit.com/search/?q=QUERY
   - Twitter/X: https://x.com/search?q=QUERY
   - StackOverflow: https://stackoverflow.com/search?q=QUERY
   - Bing: https://www.bing.com/search?q=QUERY
   - DuckDuckGo: https://duckduckgo.com/?q=QUERY
   - General site search fallback: https://www.google.com/search?q=site:DOMAIN+QUERY or standard domain search parameter.

3. PLAY VIDEO / MUSIC → action "play_video":
   Set video_query to requested title/artist.
   - YouTube: https://www.youtube.com/results?search_query=QUERY
   - Spotify: https://open.spotify.com/search/QUERY

4. ADD TO CART / SHOP / BUY → action "add_to_cart":
   Set product_query and site. Construct product search URL on Amazon, Flipkart, eBay, Walmart, Target, etc.

5. MULTI-TURN CONVERSATION & CONTINUITY:
   Remember full session context (last site, product, query). Handle follow-up commands like "search for headphones there", "add that to cart", "open the first result", "now play lofi music".

Remember: return ONLY valid JSON. No text outside the JSON object.`;

// API routes first
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history, session } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    let sessionHint = "";
    if (session && (session.currentSite || session.taskLabel)) {
      sessionHint = `\n\nCURRENT SESSION CONTEXT: site=${session.currentSite || "none"}, last_product=${session.lastProduct || "none"}, last_search=${session.lastSearchQuery || "none"}, task=${session.taskLabel || "none"}`;
    }

    // Map history to OpenAI/Groq messages format
    const formattedHistory = (history || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content,
    }));

    // Assemble messages payload
    const messages = [
      { role: "system", content: SYSTEM_PROMPT + sessionHint },
      ...formattedHistory,
      { role: "user", content: message }
    ];

    let assistantReply = "";

    // Local developer fallback when no AI API key is configured.
    // This provides deterministic responses for testing open/search actions
    // without contacting external AI services.
    if (!API_KEY || API_KEY.trim() === "" || process.env.FORCE_LOCAL_FALLBACK === '1') {
      const lower = (message || "").toLowerCase();

      // Simple matchers for obvious open/search intents
      const openMatch = lower.match(/(?:open|go to|visit)\s+(.+)/i);
      const searchMatch = lower.match(/(?:search for|search)\s+(.+?)(?: on (youtube|google|amazon|flipkart|bing))?$/i);

      if (openMatch) {
        let target = openMatch[1].trim();

        // If user said plain words like "google" or "youtube", normalize to domain
        if (!/^https?:\/\//i.test(target)) {
          // strip words like 'dot com' or trailing punctuation
          target = target.replace(/\s+dot\s+com/gi, '.com').replace(/[.,!?]$/g, '');

          // If contains a space still, assume it's a site name and append .com
          if (target.indexOf(' ') !== -1 && !target.includes('.')) {
            target = target.split(' ')[0];
          }

          if (!target.includes('.')) {
            target = `www.${target}.com`;
          }

          target = `https://${target}`;
        }

        assistantReply = JSON.stringify({
          speech: `Opening ${target}`,
          action: 'open_url',
          url: target,
          task_label: `Opening ${new URL(target).hostname}`,
          video_query: '',
          product_query: '',
          site: new URL(target).hostname.split('.').slice(-2).join('.')
        });
      } else if (searchMatch) {
        const query = encodeURIComponent(searchMatch[1].trim());
        const site = (searchMatch[2] || 'google').toLowerCase();
        let url = `https://www.google.com/search?q=${query}`;
        if (site.includes('youtube')) url = `https://www.youtube.com/results?search_query=${query}`;
        if (site.includes('amazon')) url = `https://www.amazon.com/s?k=${query}`;
        if (site.includes('flipkart')) url = `https://www.flipkart.com/search?q=${query}`;

        assistantReply = JSON.stringify({
          speech: `Searching ${site} for ${decodeURIComponent(query)}`,
          action: 'search',
          url,
          task_label: `Search ${site}`,
          video_query: site.includes('youtube') ? decodeURIComponent(query) : '',
          product_query: site.includes('amazon') || site.includes('flipkart') ? decodeURIComponent(query) : '',
          site,
        });
      }
    }

    // If the local fallback produced a reply, return it immediately (skip external AI).
    if (assistantReply) {
      try {
        const parsed = JSON.parse(assistantReply);
        return res.json(parsed);
      } catch (e) {
        return res.json({ speech: assistantReply, action: 'none', url: '', task_label: '' });
      }
    }

    // Function to try Groq API with given key
    const tryGroq = async (key: string) => {
      const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: messages,
          response_format: { type: "json_object" },
          temperature: 0.6,
          max_tokens: 1024,
        }),
      });

      if (!resp.ok) {
        throw new Error(`Groq status ${resp.status}: ${await resp.text()}`);
      }
      const data = await resp.json();
      return data.choices[0].message.content;
    };

    // Determine primary provider
    const isGroq = API_KEY.startsWith("gsk_");

    if (isGroq) {
      try {
        assistantReply = await tryGroq(API_KEY);
      } catch (err: any) {
        console.error("Groq primary call error:", err?.message || err);
        return res.status(500).json({ error: "Failed to communicate with Groq AI service.", details: String(err) });
      }
    } else {
      // Primary provider: Gemini API
      let geminiSuccess = false;
      const geminiModels = ["gemini-flash-latest", "gemini-2.0-flash", "gemini-flash-lite-latest"];

      for (const modelName of geminiModels) {
        try {
          const ai = new GoogleGenAI({ apiKey: API_KEY });
          const contents = [
            { role: "user", parts: [{ text: SYSTEM_PROMPT + sessionHint }] },
            ...formattedHistory.map((m: any) => ({
              role: m.role === "user" ? "user" : "model",
              parts: [{ text: m.content }],
            })),
            { role: "user", parts: [{ text: message }] },
          ];

          const response = await ai.models.generateContent({
            model: modelName,
            contents: contents as any,
            config: {
              responseMimeType: "application/json",
              temperature: 0.6,
            },
          });

          if (response.text) {
            assistantReply = response.text;
            geminiSuccess = true;
            break;
          }
        } catch (mErr: any) {
          console.warn(`Gemini model ${modelName} failed:`, mErr?.message || String(mErr));
        }
      }

      // If Gemini fails (e.g. quota limit), fallback to backup Groq key
      if (!geminiSuccess) {
        console.warn("Gemini API call exhausted/failed. Falling back to Groq backup provider...");
        const backupGroqKey = process.env.GROQ_API_KEY || "";
        try {
          assistantReply = await tryGroq(backupGroqKey);
        } catch (backupErr: any) {
          console.error("Groq backup provider error:", backupErr?.message || backupErr);
          return res.status(500).json({
            error: "Failed to communicate with AI services (Gemini quota exceeded and backup Groq failed).",
            details: String(backupErr),
          });
        }
      }
    }

    // Parse the response content as JSON and send back
    try {
      const parsedReply = JSON.parse(assistantReply);
      return res.json(parsedReply);
    } catch (parseError) {
      console.error("Failed to parse AI response content:", assistantReply);
      return res.json({
        speech: assistantReply,
        action: "none",
        url: "",
        task_label: "",
        video_query: "",
        product_query: "",
        site: "",
      });
    }
  } catch (error: any) {
    console.error("Server Error in /api/chat:", error);
    return res.status(500).json({ error: error.message || "Internal server error." });
  }
});

// Serve Vite files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Sphere Server] listening on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer();
