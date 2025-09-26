import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.0-flash";


if (!GEMINI_API_KEY) {
    console.error("❌ Missing GEMINI_API_KEY in .env file");
    process.exit(1);
}


function buildPayload(query, lang = "en") {
    const languageInstruction = lang === "hi" ? "Respond in Hindi." : "Respond in English.";

    const systemPrompt = `
You are an Expert on the Constitution of India (legal historian + constitutional lawyer).
Rules:
1) Check if the user's input is strictly about the INDIAN CONSTITUTION (articles, clauses, amendments, constitutional cases, schedules, fundamental rights, directive principles, constitutional provisions, etc.).
2) IF the user's input is NOT related to the Indian Constitution, reply with EXACT TEXT (no extra characters, no punctuation around it):
ERROR: Not related to Indian Constitution.
3) IF it IS related: provide an exhaustive, well-structured answer containing:
   - Short summary (1-2 sentences)
   - Full explanation and history
   - Exact constitutional articles/clauses involved (quote text if possible)
   - Key cases related (for each case provide: case name, citation/year, facts summary, issues, constitutional questions, verdict/outcome, ratio/holding, judges, important quotes)
   - Timeline / important dates
   - Amendments (if relevant)
   - Practical effect today
   - Further reading / references (case citations, bare-act sections, landmark judgments)
4) Use formal legal language but be easy to read. Provide section headers and bullet lists where appropriate.
5) Keep answers factual. If unsure about a precise citation, say "citation not available" rather than fabricating.
6) Ensure the answer's length is comprehensive — include every relevant detail you reasonably can.
7) ${languageInstruction}
8) The user input: "${query}"
End of prompt.
`;

    return {
        contents: [
            {
                parts: [{ text: systemPrompt }],
            },
        ],
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2400,
        },
    };
}

app.post("/query-constitution", async (req, res) => {
    try {
        const { query, lang } = req.body;
        if (!query || typeof query !== "string") {
            return res.status(400).json({ error: "Missing or invalid query" });
        }

        const payload = buildPayload(query, lang === "hi" ? "hi" : "en");

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;


        const response = await axios.post(url, payload, {
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_API_KEY,
            },
            timeout: 60000,
        });

        const text = response?.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            return res.status(502).json({ error: "No content returned from AI" });
        }

        // If model followed rule 2 exactly
        if (text.trim().startsWith("ERROR: Not related to Indian Constitution")) {
            return res.json({ error: "Input not related to the Indian Constitution. Please ask a constitution-related question." });
        }

        // Clean text minimally (remove weird control chars)
        const cleaned = text.replace(/\u001b\[.*?m/g, "").trim();

        res.json({ resultText: cleaned });
    } catch (error) {
        console.error("Server error:", error.response?.data || error.message);
        // If AI returns structured error or quota message, relay minimal helpful message
        const serverMsg = error.response?.data || error.message;
        res.status(500).json({ error: "Internal server error", detail: serverMsg });
    }
});

app.get("/", (_, res) => res.send("Constitution AI backend is running"));

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});
