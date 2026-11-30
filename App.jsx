import { useEffect, useRef, useState } from "react";
import {
  ArrowUp, Mic, MicOff, Volume2, VolumeX, Sparkles,
  BriefcaseBusiness, FileText, MessageCircle, Languages,
  GraduationCap, RotateCcw, CircleHelp
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const languageOptions = [
  { value: "te-IN", label: "తెలుగు" },
  { value: "hi-IN", label: "हिन्दी" },
  { value: "en-IN", label: "English" }
];

const quickPrompts = [
  { icon: BriefcaseBusiness, title: "Career guidance", prompt: "How do I choose a career after graduation?" },
  { icon: FileText, title: "Resume help", prompt: "Help me prepare my first resume." },
  { icon: MessageCircle, title: "Mock interview", prompt: "Start a beginner mock interview." },
  { icon: Languages, title: "English practice", prompt: "Help me practice spoken English." }
];

const welcome = {
  role: "assistant",
  text: "Namaskaram! I am VoiceFirst. Ask me about careers, resumes, interviews, or English practice. You can type or use your voice."
};

export default function App() {
  const [messages, setMessages] = useState([welcome]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("te-IN");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setNotice("Speech playback is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNotice("Voice input is not supported here. Try Chrome or type your question.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => {
      setListening(true);
      setNotice("Listening… speak now.");
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setInput((current) => current ? `${current} ${transcript}` : transcript);
      setNotice("Voice captured. Press send when ready.");
    };
    recognition.onerror = (event) => {
      setNotice(`Voice input issue: ${event.error}. You can type instead.`);
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  }

  async function sendMessage(text = input) {
    const question = text.trim();
    if (!question || busy) return;
    stopSpeaking();
    setNotice("");
    setInput("");
    const history = messages.map(({ role, text: content }) => ({ role, content }));
    setMessages((old) => [...old, { role: "user", text: question }]);
    setBusy(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history, language })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Server error ${response.status}`);
      const reply = data.reply || "I could not prepare a response. Please try again.";
      setMessages((old) => [...old, { role: "assistant", text: reply }]);
      speak(reply);
      if (data.mode === "demo") {
        setNotice("Demo mode: sample career guidance is running. A generative AI model is not connected yet.");
      }
    } catch (error) {
      setMessages((old) => [
        ...old,
        { role: "assistant", text: "I couldn't reach the VoiceFirst server. Please check that the backend is running." }
      ]);
      setNotice(`Connection issue: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  function resetChat() {
    stopSpeaking();
    recognitionRef.current?.stop();
    setListening(false);
    setMessages([welcome]);
    setNotice("");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="VoiceFirst home">
          <span className="brand-mark"><Sparkles size={21} /></span>
          <span>Voice<span>First</span><small>YOUR VOICE, YOUR FUTURE</small></span>
        </a>
        <div className="top-actions">
          <label className="language-select">
            <Languages size={16} />
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <button className="icon-button" onClick={resetChat} title="Reset conversation">
            <RotateCcw size={17} />
          </button>
        </div>
      </header>

      <main id="home" className="main-layout">
        <section className="hero">
          <div className="eyebrow"><span className="status-dot" /> CAREER SUPPORT THAT LISTENS</div>
          <h1>Your future starts<br /><em>with your voice.</em></h1>
          <p className="hero-copy">
            Explore career paths, build your resume, practice interviews,
            and grow your communication skills — one conversation at a time.
          </p>
          <div className="feature-pills">
            <span><GraduationCap size={15} /> Student-focused</span>
            <span><Languages size={15} /> Multilingual demo</span>
            <span><Mic size={15} /> Voice-first</span>
          </div>
        </section>

        <section className="workspace">
          <div className="chat-heading">
            <div>
              <div className="section-kicker">YOUR CAREER COMPANION</div>
              <h2>Let’s talk about your future</h2>
            </div>
            <span className="online-badge"><i /> Demo assistant</span>
          </div>

          {messages.length === 1 && (
            <div className="prompt-grid">
              {quickPrompts.map(({ icon: Icon, title, prompt }) => (
                <button className="prompt-card" key={title} onClick={() => sendMessage(prompt)}>
                  <span className="prompt-icon"><Icon size={19} /></span>
                  <span>{title}</span>
                  <ArrowUp className="prompt-arrow" size={15} />
                </button>
              ))}
            </div>
          )}

          <div className="conversation" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
                {message.role === "assistant" && <span className="assistant-avatar"><Sparkles size={15} /></span>}
                <div className="message-bubble">
                  <p>{message.text}</p>
                  {message.role === "assistant" && (
                    <button className="speak-button" onClick={() => speak(message.text)}>
                      <Volume2 size={14} /> Listen
                    </button>
                  )}
                </div>
              </article>
            ))}
            {busy && <div className="typing"><span /><span /><span /> Preparing a response…</div>}
            <div ref={bottomRef} />
          </div>

          <div className="composer">
            <button
              className={`mic-button ${listening ? "recording" : ""}`}
              onClick={startListening}
              title={listening ? "Stop listening" : "Start voice input"}
            >
              {listening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && sendMessage()}
              placeholder="Ask about your career, resume, or interview…"
              aria-label="Your message"
            />
            <button className="send-button" onClick={() => sendMessage()} disabled={!input.trim() || busy}>
              <ArrowUp size={20} />
            </button>
          </div>
          <div className="composer-foot">
            <span>{listening ? "Listening to your voice…" : "You can type or speak in your selected language."}</span>
            <span>{speaking ? <button onClick={stopSpeaking}><VolumeX size={13} /> Stop audio</button> : "VoiceFirst demo"}</span>
          </div>
          {notice && <div className="notice"><CircleHelp size={15} /> {notice}</div>}
        </section>

        <footer className="footer">
          <span>Built for students across India.</span>
          <span>VoiceFirst · Prototype demo</span>
        </footer>
      </main>
    </div>
  );
}
