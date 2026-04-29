import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus, vs } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeBlockProps {
  code: string;
  language: string;
  isDark: boolean;
}

export function CodeBlock({ code, language, isDark }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!code) return null;

  return (
    <div className="relative group my-6 border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 bg-[#FDFCF9] dark:bg-[#1A1A1A]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/5">
        <span className="text-[9px] uppercase tracking-widest font-sans font-bold text-[#1A1A1A] dark:text-[#EBE9E4] opacity-70">
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 text-[9px] uppercase tracking-widest font-sans font-bold text-[#1A1A1A] bg-transparent border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FDFCF9] dark:text-[#EBE9E4] dark:border-[#EBE9E4] dark:hover:bg-[#EBE9E4] dark:hover:text-[#1A1A1A] transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
        >
          {copied ? <Check size={12} className="text-[#C1532F]" /> : <Copy size={12} />}
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
      <div className="overflow-x-auto text-sm">
        <SyntaxHighlighter
          language={language}
          style={isDark ? vscDarkPlus : vs}
          customStyle={{ margin: 0, padding: "1rem", background: "transparent" }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
