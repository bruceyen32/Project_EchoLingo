import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

function getAIInstance(req: express.Request): GoogleGenAI | null {
  const customKey = req.headers['x-gemini-api-key'] as string;
  if (customKey && customKey.trim().length > 0) {
    return new GoogleGenAI({ apiKey: customKey.trim() });
  }
  return null;
}

app.post("/api/generate-assessment", async (req, res) => {
  const currentAI = getAIInstance(req);
  if (!currentAI) return res.status(401).json({ error: "API Key missing. Please click the Settings gear icon to enter your Gemini API Key." });
  try {
      const prompt = `Generate an English vocabulary assessment quiz to determine the user's proficiency level (from CEFR A1 to C2).
  Return exactly 5 multiple-choice questions. 
  Question 1 should test A1/A2 (Beginner) vocabulary.
  Question 2 should test B1 (Intermediate) vocabulary.
  Question 3 should test B2 (Upper Intermediate) vocabulary.
  Question 4 should test C1 (Advanced) vocabulary.
  Question 5 should test C2 (Mastery, GRE/TOEFL level) vocabulary.
  Format as JSON:
  {
    "questions": [
      {
        "id": "q1",
        "text": "Fill in the blank: She always ___ her keys at home.",
        "options": ["leave", "leaves", "leaving", "left"],
        "answer": "leaves",
        "difficulty": "A1"
      }
    ]
  }
  Return ONLY valid JSON.`;
  
      const response = await currentAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });
  
      const text = response.text || "{}";
      const cleanText = text.replace(/^```json/, '').replace(/```$/, '').trim();
      const data = JSON.parse(cleanText);
      res.json(data);
    } catch (error: any) {
      console.error("Assessment error:", error);
      res.status(error.status || 500).json({ error: error.message || "Failed to generate assessment" });
    }
  });
  
  app.post("/api/evaluate-assessment", (req, res) => {
    // Evaluation based on score
    const { score } = req.body; // 0 to 5
    // Map score directly to a level from 1 to 5
    let level = 1;
    if (score === 2) level = 2; // ~A2/B1
    if (score === 3) level = 3; // ~B2
    if (score === 4) level = 4; // ~C1
    if (score === 5) level = 5; // ~C2
    res.json({ level });
  });
  
  app.post("/api/add-custom-word", async (req, res) => {
    const currentAI = getAIInstance(req);
    if (!currentAI) return res.status(401).json({ error: "API Key missing. Please click the Settings gear icon to enter your Gemini API Key." });
    try {
      const { word } = req.body;
      if (!word) return res.status(400).json({ error: "Word is required" });
      
      const prompt = `Provide the details for the English word "${word}".
  For this word, provide:
  1. The word itself (corrected for spelling if necessary).
  2. Its primary meaning in Traditional Chinese.
  3. 3 short, conversational, and practical example sentences using the word. These sentences will be used for a commuting/jogging listening repetition app, so they must be clear, easy to hear, and very natural.
  
  Format as JSON:
  {
    "word": "...",
    "meaning": "...",
    "sentences": ["...", "...", "..."]
  }
  Return ONLY valid JSON.`;
  
      const response = await currentAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });
  
      const text = response.text || "{}";
      const cleanText = text.replace(/^```json/, '').replace(/```$/, '').trim();
      const data = JSON.parse(cleanText);
      res.json(data);
    } catch (error: any) {
      console.error("Add custom word error:", error);
      res.status(error.status || 500).json({ error: error.message || "Failed to add custom word" });
    }
  });

const CEFR_DICTIONARY: Record<number, any[]> = {
  1: [
    { word: "apple", meaning: "蘋果 (名詞)", sentences: ["I eat an apple every day.", "This red apple is sweet.", "She bought some apples."] },
    { word: "book", meaning: "書 (名詞)", sentences: ["She is reading a book.", "The book is on the table.", "I like this book."] },
    { word: "cat", meaning: "貓 (名詞)", sentences: ["My cat is sleeping.", "The cat likes to play.", "We have a black cat."] },
    { word: "water", meaning: "水 (名詞)", sentences: ["I need a glass of water.", "Drink plenty of water.", "The water is cold."] },
    { word: "travel", meaning: "旅行 (動詞)", sentences: ["I love to travel.", "They travel by train.", "We travel every summer."] },
    { word: "happy", meaning: "快樂的 (形容詞)", sentences: ["She is very happy.", "They look happy together.", "I am happy to see you."] },
    { word: "friend", meaning: "朋友 (名詞)", sentences: ["She is my best friend.", "We are good friends.", "He is a new friend."] },
    { word: "learn", meaning: "學習 (動詞)", sentences: ["I want to learn Spanish.", "He learns quickly.", "We learn every day."] },
    { word: "beautiful", meaning: "美麗的 (形容詞)", sentences: ["The flowers are beautiful.", "She has a beautiful voice.", "It is a beautiful day."] },
    { word: "weekend", meaning: "週末 (名詞)", sentences: ["What are your plans for the weekend?", "I usually relax on the weekend.", "Have a great weekend!"] }
  ],
  2: [
    { word: "experience", meaning: "經驗 (名詞)", sentences: ["She has experience in marketing.", "It was a wonderful experience.", "He learned from experience."] },
    { word: "environment", meaning: "環境 (名詞)", sentences: ["We must protect the environment.", "A healthy work environment is key.", "The environment is changing."] },
    { word: "opportunity", meaning: "機會 (名詞)", sentences: ["This is a rare opportunity.", "Take advantage of this opportunity.", "Don't miss the opportunity."] },
    { word: "communicate", meaning: "溝通 (動詞)", sentences: ["We need to communicate clearly.", "They communicate via email.", "Let's communicate better."] },
    { word: "decision", meaning: "決定 (名詞)", sentences: ["It was a tough decision to make.", "Have you made a decision yet?", "His decision was final."] },
    { word: "successful", meaning: "成功的 (形容詞)", sentences: ["The event was successful.", "He is a successful leader.", "We had a successful meeting."] },
    { word: "suggest", meaning: "建議 (動詞)", sentences: ["I suggest we leave early.", "Can you suggest a restaurant?", "He suggested a new plan."] },
    { word: "improve", meaning: "改善 (動詞)", sentences: ["I want to improve my English.", "The weather is improving.", "This will improve our sales."] },
    { word: "knowledge", meaning: "知識 (名詞)", sentences: ["He has great knowledge of art.", "Knowledge is power.", "She shared her knowledge."] },
    { word: "develop", meaning: "發展 (動詞)", sentences: ["We need to develop new skills.", "The city is developing fast.", "They develop new software."] }
  ],
  3: [
    { word: "analyze", meaning: "分析 (動詞)", sentences: ["We need to analyze the data.", "The scientist analyzed it.", "Let's analyze the problem."] },
    { word: "significant", meaning: "重大的 (形容詞)", sentences: ["There was a significant change.", "This is a significant discovery.", "The savings were significant."] },
    { word: "consequence", meaning: "後果 (名詞)", sentences: ["Accept the consequences.", "It had serious consequences.", "What is the consequence?"] },
    { word: "implement", meaning: "實施 (動詞)", sentences: ["We will implement the policy.", "When will it be implemented?", "To implement the changes."] },
    { word: "evaluate", meaning: "評估 (動詞)", sentences: ["They evaluated the program.", "It's hard to evaluate.", "We evaluate performance yearly."] },
    { word: "perspective", meaning: "觀點 (名詞)", sentences: ["Look from a new perspective.", "Her perspective is interesting.", "It puts things in perspective."] },
    { word: "strategy", meaning: "策略 (名詞)", sentences: ["We need a better strategy.", "The strategy was brilliant.", "Develop a winning strategy."] },
    { word: "contribute", meaning: "貢獻 (動詞)", sentences: ["Everyone should contribute.", "He contributed to the project.", "Contribute your ideas."] },
    { word: "efficient", meaning: "有效率的 (形容詞)", sentences: ["This new system is efficient.", "She is an efficient worker.", "We need efficient methods."] },
    { word: "innovative", meaning: "創新的 (形容詞)", sentences: ["They make innovative products.", "We need innovative solutions.", "His ideas are innovative."] }
  ],
  4: [
    { word: "ubiquitous", meaning: "無所不在的 (形容詞)", sentences: ["Smartphones are ubiquitous.", "The brand is ubiquitous.", "Pollution is ubiquitous."] },
    { word: "mitigate", meaning: "減輕 (動詞)", sentences: ["Efforts to mitigate the disaster.", "We must mitigate risks.", "Mitigate the impact."] },
    { word: "ambiguous", meaning: "模稜兩可的 (形容詞)", sentences: ["His response was ambiguous.", "The wording is ambiguous.", "It's an ambiguous situation."] },
    { word: "paradigm", meaning: "典範/思維模式 (名詞)", sentences: ["A shift in the paradigm.", "It's a new paradigm.", "The dominant paradigm."] },
    { word: "eloquent", meaning: "雄辯的 (形容詞)", sentences: ["She gave an eloquent speech.", "His writing is eloquent.", "An eloquent speaker."] },
    { word: "meticulous", meaning: "一絲不苟的 (形容詞)", sentences: ["It requires meticulous planning.", "He is meticulous.", "Meticulous attention to detail."] },
    { word: "profound", meaning: "深遠的 (形容詞)", sentences: ["A profound impact on me.", "It's a profound question.", "He showed profound respect."] },
    { word: "resilient", meaning: "有韌性的 (形容詞)", sentences: ["Children are often resilient.", "A resilient economy.", "We must be resilient."] },
    { word: "exacerbate", meaning: "惡化 (動詞)", sentences: ["This will exacerbate the issue.", "The weather exacerbated it.", "Don't exacerbate the problem."] },
    { word: "ephemeral", meaning: "短暫的 (形容詞)", sentences: ["Fame is often ephemeral.", "Ephemeral beauty of flowers.", "An ephemeral moment."] }
  ],
  5: [
    { word: "obfuscate", meaning: "混淆/使模糊 (動詞)", sentences: ["Politicians often obfuscate the truth.", "He tried to obfuscate the issue.", "The jargon obfuscates the meaning."] },
    { word: "sycophant", meaning: "諂媚者 (名詞)", sentences: ["He was surrounded by sycophants.", "A true sycophant at work.", "Don't be a sycophant."] },
    { word: "esoteric", meaning: "深奧難懂的 (形容詞)", sentences: ["The book was too esoteric.", "An esoteric subject.", "Esoteric philosophical concepts."] },
    { word: "cacophony", meaning: "嘈雜聲 (名詞)", sentences: ["A cacophony of alarms.", "The city's cacophony.", "It created a cacophony."] },
    { word: "apocryphal", meaning: "真實性可疑的 (形容詞)", sentences: ["The story is likely apocryphal.", "An apocryphal tale.", "Many such stories are apocryphal."] },
    { word: "lugubrious", meaning: "悲戚的 (形容詞)", sentences: ["A lugubrious facial expression.", "The music was lugubrious.", "He sounded lugubrious."] },
    { word: "ostentatious", meaning: "炫耀的 (形容詞)", sentences: ["An ostentatious display of wealth.", "Her dress was ostentatious.", "Very ostentatious behavior."] },
    { word: "pedantic", meaning: "迂腐的/賣弄學問的 (形容詞)", sentences: ["His lectures were pedantic.", "A pedantic argument.", "Don't be so pedantic about it."] },
    { word: "iconoclast", meaning: "反傳統者 (名詞)", sentences: ["He is known as an iconoclast.", "An iconoclastic view.", "The director was an iconoclast."] },
    { word: "superfluous", meaning: "多餘的 (形容詞)", sentences: ["The extra words are superfluous.", "Superfluous information.", "It seemed completely superfluous."] }
  ]
};

  app.post("/api/generate-words", async (req, res) => {
    try {
      const { level, count = 5 } = req.body;
      const parsedLevel = Math.max(1, Math.min(5, Number(level) || 1));
      const pool = CEFR_DICTIONARY[parsedLevel] || CEFR_DICTIONARY[1];
      
      const shuffled = [...pool].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, count);

      res.json({ words: selected });
    } catch (error: any) {
      console.error("Generate static words error:", error);
      res.status(500).json({ error: "Failed to fetch static words database" });
    }
  });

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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
