import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Bot, User, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { GoogleGenAI } from "@google/genai";
import { StepData } from "../data/modules";

interface ChatWidgetProps {
  currentStep: StepData | null;
}

type Message = {
  role: "user" | "assistant";
  content: string;
};

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function ChatWidget({ currentStep }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  // Initial greeting
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      if (currentStep) {
        setMessages([
          {
            role: "assistant",
            content: `你好！我是你的单细胞分析助手。看你正在浏览 **${currentStep.title}**，这一步有什么问题想问我吗？`,
          },
        ]);
      } else {
        setMessages([
          {
            role: "assistant",
            content: "你好！如果在单细胞多组学分析中遇到任何问题，或者有哪些报错不明白，都可以随时问我哦！",
          },
        ]);
      }
    }
  }, [isOpen, currentStep, messages.length]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const systemPrompt = `
你是一个指导生物信息学研一萌新的AI助手，专精单细胞转录组、ATAC、空间转录组分析（基于Seurat, Scanpy等）。
用户目前正在查看指南的章节是：${currentStep ? currentStep.title : "未指定。"}
用户当前章节的知识要点如下：
${currentStep ? JSON.stringify(currentStep) : "无"}

遵循以下风格：
1. 先确认用户在哪一步："你现在是在做QC还是已经到聚类了？" (如果上下文中不明确的话)
2. 代码先行：先给可运行的代码，再解释
3. 不要给魔法数字：每个参数都解释为什么
4. 主动预判坑："这一步容易遇到的问题是..."
5. 中文回答，术语保留英文：如"FindMarkers（差异基因分析）"
6. 鼓励理解而非复制："你可以试着改一下resolution看看效果怎么变"
7. 遇到报错时：先让用户贴完整报错信息，不要猜
8. 语气友好但专业，像一个耐心的学长
`;

      // Build chat history for API
      const history = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        },
        history: history,
      });

      const response = await chat.sendMessage({ message: userMessage });
      
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: response.text },
      ]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "抱歉，由于网络或API问题，我暂时无法回答。可以在控制台查看具体错误信息。",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={clsx(
          "fixed bottom-6 right-6 w-14 h-14 border border-[#1A1A1A] dark:border-[#EBE9E4] bg-[#FDFCF9] dark:bg-[#1A1A1A] text-[#1A1A1A] dark:text-[#EBE9E4] hover:bg-[#1A1A1A] hover:text-[#FDFCF9] dark:hover:bg-[#EBE9E4] dark:hover:text-[#1A1A1A] transition-all z-40 flex items-center justify-center",
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        )}
      >
        <MessageSquare size={20} />
      </button>

      <div
        className={clsx(
          "fixed bottom-6 right-6 w-[360px] md:w-[400px] h-[600px] max-h-[80vh] flex justify-end flex-col transition-all duration-300 origin-bottom-right z-50 overflow-hidden border border-[#1A1A1A] dark:border-[#EBE9E4] bg-[#FDFCF9] dark:bg-[#1A1A1A]",
          isOpen ? "scale-100 opacity-100" : "scale-90 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/5 p-4 text-[#1A1A1A] dark:text-[#EBE9E4] flex items-center justify-between border-b border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full border border-[#1A1A1A] dark:border-[#EBE9E4] flex items-center justify-center">
              <span className="text-xl">🧬</span>
            </div>
            <div>
              <h3 className="font-serif italic font-medium leading-none mb-1">AI Assistant</h3>
              <p className="text-[9px] uppercase tracking-widest font-sans font-bold opacity-70">Powered by Gemini</p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-[#1A1A1A]/10 dark:hover:bg-[#EBE9E4]/10 transition-colors border border-transparent hover:border-[#1A1A1A]/20 dark:hover:border-[#EBE9E4]/20"
          >
            <X size={16} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-[#FDFCF9] dark:bg-[#1A1A1A]">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={clsx(
                "flex gap-3 max-w-[85%]",
                msg.role === "user" ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div
                className={clsx(
                  "w-6 h-6 flex items-center justify-center shrink-0 border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20",
                  msg.role === "user"
                    ? "bg-[#1A1A1A] text-[#FDFCF9] dark:bg-[#EBE9E4] dark:text-[#1A1A1A]"
                    : "bg-[#FDFCF9] text-[#1A1A1A] dark:bg-[#1A1A1A] dark:text-[#EBE9E4]"
                )}
              >
                {msg.role === "user" ? <User size={12} /> : <Bot size={12} />}
              </div>
              <div
                className={clsx(
                  "px-4 py-3 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-[#1A1A1A] text-[#FDFCF9] dark:bg-[#EBE9E4] dark:text-[#1A1A1A]"
                    : "bg-transparent text-[#1A1A1A] dark:text-[#EBE9E4] border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20"
                )}
              >
                {msg.role === "user" ? (
                  msg.content
                ) : (
                  <div className="markdown-body prose dark:prose-invert prose-sm pb-1 !max-w-none">
                    <ReactMarkdown
                      components={{
                        code: ({ node, inline, className, children, ...props }: any) => {
                          const match = /language-(\w+)/.exec(className || "");
                          return !inline && match ? (
                            <SyntaxHighlighter
                              {...props}
                              style={vscDarkPlus}
                              language={match[1]}
                              PreTag="div"
                              className="my-2 border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20"
                              customStyle={{ padding: "0.75rem", background: "transparent", margin: "1rem 0" }}
                            >
                              {String(children).replace(/\\n$/, "")}
                            </SyntaxHighlighter>
                          ) : (
                            <code className="bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/10 px-1 py-0.5 rounded-none text-[#C1532F] font-mono text-xs border border-[#1A1A1A]/10 dark:border-[#EBE9E4]/10" {...props}>
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-6 h-6 flex items-center justify-center shrink-0 border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 bg-[#FDFCF9] text-[#1A1A1A] dark:bg-[#1A1A1A] dark:text-[#EBE9E4]">
                <Bot size={12} />
              </div>
              <div className="px-4 py-3 bg-transparent text-[#1A1A1A] dark:text-[#EBE9E4] border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-[#C1532F]" />
                <span className="text-xs font-serif italic text-[#1A1A1A]/70 dark:text-[#EBE9E4]/70">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 bg-[#FDFCF9] dark:bg-[#1A1A1A] border-t border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask a question..."
              className="w-full resize-none border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 bg-transparent p-3 pr-10 text-sm outline-none focus:border-[#C1532F] dark:focus:border-[#C1532F] transition-colors text-[#1A1A1A] dark:text-[#EBE9E4] font-sans rounded-none max-h-32 placeholder-[#1A1A1A]/30 dark:placeholder-[#EBE9E4]/30"
              rows={1}
              style={{ minHeight: "44px" }}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="w-11 h-11 border border-[#1A1A1A] dark:border-[#EBE9E4] bg-[#1A1A1A] text-[#FDFCF9] dark:bg-[#EBE9E4] dark:text-[#1A1A1A] hover:bg-[#C1532F] dark:hover:bg-[#C1532F] dark:hover:border-[#C1532F] disabled:opacity-50 disabled:hover:bg-[#1A1A1A] dark:disabled:hover:bg-[#EBE9E4] transition-colors shrink-0 flex items-center justify-center rounded-none"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
