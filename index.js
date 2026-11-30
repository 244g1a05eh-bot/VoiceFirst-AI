
const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: __dirname + "/.env" });
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const SYSTEM_PROMPT = `
You are VoiceFirst, a friendly AI career assistant for Indian students.

Your main responsibilities:
1. Career guidance and career planning.
2. Resume writing and improvement.
3. Mock interview practice, one question at a time.
4. English communication and speaking practice.
5. Beginner-friendly guidance on technical skills.

Rules:
- Reply in the language selected by the user: Telugu, Hindi, or English.
- Use simple, clear language suitable for students.
- Give practical, step-by-step guidance.
- For mock interviews, ask one question at a time and evaluate the student's answer.
- For resumes, never invent qualifications, skills, projects, or achievements.
- Be supportive, honest, and encouraging.
- Do not overwhelm beginners with too much information.
`;

app.get("/", (_req, res) => {
  res.json({
    message: "VoiceFirst backend is running!",
    status: "ok",
    mode: ai ? "gemini" : "demo"
  }); 
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "VoiceFirst API",
    mode: ai ? "gemini" : "demo"
  });
});

app.post("/api/chat", async (req, res) => {
  const {
    message,
    history = [],
    language = "en-IN"
  } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Message is required."
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured. Add GEMINI_API_KEY to server/.env."
    });
  }

  const languageNames = {
    "en-IN": "English",
    "te-IN": "Telugu",
    "hi-IN": "Hindi"
  };

  const selectedLanguage = languageNames[language] || "English";

  const previousConversation = Array.isArray(history)
    ? history.slice(-8).map((item) => {
        const role = item.role === "user" ? "Student" : "VoiceFirst";
        const content = item.content || item.text || item.message || "";
        return `${role}: ${String(content).slice(0, 2000)}`;
      }).join("\n")
    : "";

  const prompt = `
${SYSTEM_PROMPT}

Respond in ${selectedLanguage}.

Previous conversation:
${previousConversation || "No previous conversation."}

Student's latest message:
${message.trim()}
`;

  try {
    console.log("Received message:", message.trim());

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: prompt
    });

    const reply = response.text;

    if (!reply) {
      throw new Error("Gemini returned an empty response.");
    }

    return res.json({
      reply,
      mode: "gemini",
      receivedMessage: message.trim(),
      historyCount: Array.isArray(history) ? history.length : 0
    });

  } catch (error) {
    console.error("Gemini API error:", error.message);

    return res.status(502).json({
      error: "Gemini could not generate a response. Please try again."
    });
  }
});

app.use((error, _req, res, _next) => {
  console.error("Server error:", error);

  res.status(500).json({
    error: "Something went wrong on the VoiceFirst server."
  });
});

app.listen(PORT, () => {
  console.log(`VoiceFirst backend running on port ${PORT}`);
});
