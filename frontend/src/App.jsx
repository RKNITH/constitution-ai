import React, { useState } from "react";
import { FaGavel } from "react-icons/fa";

const isHindi = (text) => /[\u0900-\u097F]/.test(text);

const App = () => {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleAsk = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      alert("Please enter a question or keyword related to the Indian Constitution.");
      return;
    }

    setIsLoading(true);
    setAnswer(null);
    setError("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/query-constitution`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, lang: isHindi(trimmed) ? "hi" : "en" }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Server Error");
      } else {
        if (data.error) {
          setError(data.error);
        } else {
          setAnswer(data.resultText);
        }
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Oops! Something went wrong while contacting the server.");
    } finally {
      setIsLoading(false);
    }
  };

  // Format output into paragraphs while removing markdown and special characters
  const renderAnswer = (text) => {
    if (!text) return null;

    // 1️⃣ Remove markdown characters: *, _, #
    let cleanedText = text.replace(/[*_#]/g, "").trim();

    // 2️⃣ Split into paragraphs by newlines
    const parts = cleanedText.split("\n").filter((p) => p.trim() !== "");

    // 3️⃣ Render paragraphs
    return parts.map((p, idx) => (
      <p key={idx} className="mb-3 leading-relaxed text-lg">
        {p}
      </p>
    ));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-slate-900 to-black text-white flex flex-col items-center p-6">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center my-8">
          <h1 className="text-4xl md:text-5xl font-bold text-yellow-400 flex items-center justify-center gap-3">
            <FaGavel className="animate-pulse" />
            Indian Constitution AI
          </h1>
          <p className="text-lg mt-2 text-gray-300">
            Ask about Articles, Cases, Amendments, or any constitutional provision. Type in English or Hindi.
          </p>
        </header>

        <main>
          <div className="bg-white/5 p-6 rounded-2xl shadow-lg backdrop-blur-md border border-yellow-400/20">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Example: Article 21  OR  Tell me about Golaknath case  OR  मुझे गोलकनाथ केस के बारे में बताइए"
              rows={4}
              className="w-full p-4 rounded-xl bg-black/60 text-yellow-200 placeholder-gray-400 focus:ring-2 focus:ring-yellow-400 focus:outline-none resize-none"
            />

            <button
              onClick={handleAsk}
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 text-xl font-bold bg-yellow-400 text-black py-4 rounded-xl hover:bg-yellow-500 transition-transform transform hover:scale-105 disabled:bg-gray-500"
            >
              {isLoading ? "Loading..." : "Ask the Constitution AI"}
            </button>
          </div>

          {error && (
            <div className="mt-6 p-6 bg-red-700/20 border border-red-600 rounded-xl text-center">
              <p className="text-lg font-semibold text-red-200">{error}</p>
            </div>
          )}

          {answer && (
            <div className="mt-8 bg-white/5 p-8 rounded-2xl shadow-2xl">
              <h2 className="text-2xl md:text-3xl font-bold text-center mb-4 text-yellow-300">
                Result
              </h2>

              <div className="prose prose-invert max-w-none">
                {renderAnswer(answer)}
              </div>
            </div>
          )}
        </main>

        <footer className="text-center mt-8 text-sm text-gray-400">
          <div>Only constitutional queries are allowed. Non-related input will be rejected.</div>
        </footer>
      </div>
    </div>
  );
};

export default App;
