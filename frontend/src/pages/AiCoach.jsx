
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  CalendarDays,
  Check,
  Copy,
  Lightbulb,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { financeService } from "../services/financeService";
import "./../assets/styles/AiCoach.css";

const MAX_MESSAGE_LENGTH = 3000;
const MAX_HISTORY = 12;

const suggestions = [
  {
    icon: Wallet,
    title: "Analyze my finances",
    description: "Give me an overview of my financial situation.",
    prompt: "Analyze my current financial situation and explain the most important things I should know.",
    color: "purple",
  },
  {
    icon: TrendingUp,
    title: "Understand my spending",
    description: "Help me understand where my money goes.",
    prompt: "Analyze my spending patterns and tell me which categories I should pay attention to.",
    color: "blue",
  },
  {
    icon: Target,
    title: "Improve my budget",
    description: "Find practical ways to manage my budget.",
    prompt: "Review my current budget and suggest practical ways to manage it better.",
    color: "green",
  },
  {
    icon: CalendarDays,
    title: "Upcoming bills",
    description: "Help me understand my recurring obligations.",
    prompt: "Review my recurring bills and tell me which upcoming obligations I should be aware of.",
    color: "orange",
  },
];

function formatTime() {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

function AiCoach() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const hasConversation = messages.length > 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const startNewChat = () => {
    if (loading) return;

    setMessages([]);
    setInput("");
    setError("");
    setCopiedId(null);

    textareaRef.current?.focus();
  };

  const sendMessage = async (customMessage) => {
    const currentMessage = (
      typeof customMessage === "string" ? customMessage : input
    ).trim();

    if (!currentMessage || loading) return;

    if (currentMessage.length > MAX_MESSAGE_LENGTH) {
      setError(`Your message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setError("");

    // Only previous messages are sent.
    // The backend appends the current message separately.
    const history = messages
      .slice(-MAX_HISTORY)
      .map(({ role, content }) => ({
        role,
        content,
      }));

    setLoading(true);
    setInput("");

    try {
        // const response = await financeService.sendCoachMessage({
        //     message: currentMessage,
        //     history,
        //     });
        // const data = response?.data;

        // if (
        //     !data?.success ||
        //     typeof data.reply !== "string" ||
        //     !data.reply.trim()
        // ) {
        //     throw new Error(
        //     data?.message || "The AI Coach returned an invalid response."
        //     );
        // }

        // const userMessage = {
        //     id: `${Date.now()}-user`,
        //     role: "user",
        //     content: currentMessage,
        //     time: formatTime(),
        // };

        // const assistantMessage = {
        //     id: `${Date.now()}-assistant`,
        //     role: "assistant",
        //     content: data.reply,
        //     time: formatTime(),
        // };

        // setMessages((previous) => [
        //     ...previous,
        //     userMessage,
        //     assistantMessage,
        // ]);
        const response = await financeService.sendCoachMessage({
          message: currentMessage,
          history,
        });

        const reply = response?.reply;

        if (response?.success !== true || typeof reply !== "string" || !reply.trim()) {
          throw new Error(
            response?.message || "The AI Coach returned an invalid response."
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: reply,
          },
        ]);
    } catch (err) {
      console.error("AI Coach Error:", err);

      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.msg ||
        err?.message ||
        "Unable to connect to your AI Coach. Please try again.";

      setError(errorMessage);
      setInput(currentMessage);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const copyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);

      window.setTimeout(() => {
        setCopiedId((current) =>
          current === message.id ? null : current
        );
      }, 1800);
    } catch {
      setError("Unable to copy this response.");
    }
  };

  return (
    <div className="ai-coach-page">
      <div className="ai-coach-background-glow ai-coach-glow-one" />
      <div className="ai-coach-background-glow ai-coach-glow-two" />

      <div className="ai-coach-container">
        {/* Header */}
        <header className="ai-coach-header">
          <div className="ai-coach-brand">
            <div className="ai-coach-brand-icon">
              <Sparkles size={21} />
            </div>

            <div>
              <h1>AI Financial Coach</h1>
              <p>Your personal financial companion</p>
            </div>
          </div>

          <div className="ai-coach-header-actions">
            <div className="ai-coach-status">
              <span className="ai-coach-status-dot" />
              AI Coach
            </div>

            <button
              type="button"
              className="ai-coach-new-chat"
              onClick={startNewChat}
              disabled={loading}
            >
              <Plus size={17} />
              <span>New chat</span>
            </button>
          </div>
        </header>

        <main className="ai-coach-layout">
          {/* Main conversation area */}
          <section className="ai-coach-main">
            {!hasConversation ? (
              <div className="ai-coach-welcome">
                <div className="ai-coach-welcome-icon">
                  <div className="ai-coach-icon-orbit orbit-one" />
                  <div className="ai-coach-icon-orbit orbit-two" />
                  <Bot size={43} strokeWidth={1.6} />
                  <Sparkles
                    className="ai-coach-floating-sparkle"
                    size={19}
                  />
                </div>

                <span className="ai-coach-eyebrow">
                  <Sparkles size={13} />
                  SMARTER FINANCIAL DECISIONS
                </span>

                <h2>
                  Your money deserves
                  <span> a smarter strategy.</span>
                </h2>

                <p className="ai-coach-welcome-description">
                  Ask questions about your income, expenses, budgets,
                  spending habits, and recurring bills. Your AI Coach
                  uses your available SpendWise financial information
                  to provide practical guidance.
                </p>

                <div className="ai-coach-suggestion-heading">
                  <span>What would you like help with?</span>
                  <span className="ai-coach-suggestion-caption">
                    SELECT A TOPIC
                  </span>
                </div>

                <div className="ai-coach-suggestions">
                  {suggestions.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        type="button"
                        className="ai-coach-suggestion-card"
                        key={item.title}
                        onClick={() => sendMessage(item.prompt)}
                        disabled={loading}
                      >
                        <div
                          className={`ai-coach-suggestion-icon ${item.color}`}
                        >
                          <Icon size={21} />
                        </div>

                        <div className="ai-coach-suggestion-content">
                          <h3>{item.title}</h3>
                          <p>{item.description}</p>
                        </div>

                        <ArrowUpRight
                          size={17}
                          className="ai-coach-suggestion-arrow"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="ai-coach-conversation">
                <div className="ai-coach-conversation-heading">
                  <div>
                    <span className="ai-coach-eyebrow">
                      <MessageCircle size={13} />
                      YOUR CONVERSATION
                    </span>
                    <h2>Let's work on your finances.</h2>
                  </div>

                  <span className="ai-coach-message-count">
                    {messages.length} messages
                  </span>
                </div>

                <div className="ai-coach-messages">
                  {messages.map((message) => (
                    <div
                      className={`ai-coach-message-row ${
                        message.role === "user"
                          ? "user-message-row"
                          : "assistant-message-row"
                      }`}
                      key={message.id}
                    >
                      {message.role === "assistant" && (
                        <div className="ai-coach-avatar assistant-avatar">
                          <Sparkles size={17} />
                        </div>
                      )}

                      <div className="ai-coach-message-content">
                        <div className="ai-coach-message-meta">
                          <strong>
                            {message.role === "user"
                              ? "You"
                              : "SpendWise AI"}
                          </strong>
                          <span>{message.time}</span>
                        </div>

                        <div
                          className={`ai-coach-bubble ${
                            message.role === "user"
                              ? "user-bubble"
                              : "assistant-bubble"
                          }`}
                        >
                          {message.role === "assistant" ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {message.content}
                            </ReactMarkdown>
                          ) : (
                            <p>{message.content}</p>
                          )}
                        </div>

                        {message.role === "assistant" && (
                          <button
                            type="button"
                            className="ai-coach-copy-button"
                            onClick={() => copyMessage(message)}
                            aria-label="Copy AI response"
                          >
                            {copiedId === message.id ? (
                              <>
                                <Check size={14} />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy size={14} />
                                Copy response
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {message.role === "user" && (
                        <div className="ai-coach-avatar user-avatar">
                          <span>Y</span>
                        </div>
                      )}
                    </div>
                  ))}

                  {loading && (
                    <div className="ai-coach-message-row assistant-message-row">
                      <div className="ai-coach-avatar assistant-avatar">
                        <Sparkles size={17} />
                      </div>

                      <div className="ai-coach-message-content">
                        <div className="ai-coach-message-meta">
                          <strong>SpendWise AI</strong>
                          <span>Thinking...</span>
                        </div>

                        <div className="ai-coach-bubble assistant-bubble">
                          <div className="ai-coach-typing">
                            <span />
                            <span />
                            <span />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="ai-coach-error">
                <AlertCircle size={17} />
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                >
                  ×
                </button>
              </div>
            )}

            {/* Input */}
            <div className="ai-coach-input-area">
              <form
                className="ai-coach-input-box"
                onSubmit={handleSubmit}
              >
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your finances..."
                  rows={1}
                  maxLength={MAX_MESSAGE_LENGTH}
                  disabled={loading}
                />

                <div className="ai-coach-input-footer">
                  <span className="ai-coach-input-hint">
                    <Sparkles size={13} />
                    AI-powered financial guidance
                  </span>

                  <div className="ai-coach-input-actions">
                    <span className="ai-coach-character-count">
                      {input.length}/{MAX_MESSAGE_LENGTH}
                    </span>

                    <button
                      type="submit"
                      className="ai-coach-send-button"
                      disabled={!input.trim() || loading}
                      aria-label="Send message"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </form>

              <p className="ai-coach-disclaimer">
                <ShieldCheck size={13} />
                Your financial information is processed through
                your authenticated SpendWise account. AI responses
                may contain errors; verify important decisions.
              </p>
            </div>
          </section>

          {/* Right information panel */}
          <aside className="ai-coach-sidebar">
            <div className="ai-coach-sidebar-card coach-profile-card">
              <div className="ai-coach-profile-top">
                <div className="ai-coach-profile-icon">
                  <Bot size={27} />
                  <span />
                </div>

                <div>
                  <h3>SpendWise AI</h3>
                  <p>Your financial companion</p>
                </div>
              </div>

              <div className="ai-coach-profile-divider" />

              <p className="ai-coach-profile-description">
                Get a clearer understanding of your finances and
                make more informed everyday decisions.
              </p>

              <div className="ai-coach-profile-tags">
                <span>Personalized</span>
                <span>Data-aware</span>
                <span>Practical</span>
              </div>
            </div>

            <div className="ai-coach-sidebar-card">
              <div className="ai-coach-sidebar-title">
                <Lightbulb size={19} />
                <h3>Things you can ask</h3>
              </div>

              <ul className="ai-coach-question-list">
                <li>Where am I spending the most?</li>
                <li>How much of my budget remains?</li>
                <li>Which category needs attention?</li>
                <li>What recurring bills are coming up?</li>
                <li>How can I improve my spending habits?</li>
              </ul>
            </div>

            <div className="ai-coach-sidebar-card ai-coach-trust-card">
              <div className="ai-coach-trust-icon">
                <ShieldCheck size={21} />
              </div>

              <h3>Built around your data</h3>

              <p>
                The coach uses the financial report generated
                by SpendWise. It does not independently access
                your bank account.
              </p>
            </div>

            <div className="ai-coach-sidebar-footer">
              <Sparkles size={14} />
              <span>Make every financial decision count.</span>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}

export default AiCoach;
