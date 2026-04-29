/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { ContentArea } from "./components/ContentArea";
import { ChatWidget } from "./components/ChatWidget";
import { allSteps, modules } from "./data/modules";
import { Menu } from "lucide-react";

export default function App() {
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const currentStep = allSteps.find((s) => s.id === currentStepId) || null;
  const currentModule =
    modules.find((m) => m.steps.some((s) => s.id === currentStepId)) || null;

  return (
    <div className="flex h-screen bg-[#FDFCF9] dark:bg-[#1A1A1A] transition-colors duration-300 font-sans overflow-hidden text-[#1A1A1A] dark:text-[#EBE9E4]">
      <Sidebar
        currentStepId={currentStepId}
        onStepSelect={setCurrentStepId}
        isDark={isDark}
        toggleDark={() => setIsDark(!isDark)}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />
      
      <main className="flex-1 flex flex-col h-full overflow-y-auto md:ml-72 relative">
        <div className="md:hidden p-4 border-b border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 flex items-center gap-3 bg-[#FDFCF9]/80 dark:bg-[#1A1A1A]/80 backdrop-blur-md sticky top-0 z-30">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 rounded-md text-[#1A1A1A] dark:text-[#EBE9E4] hover:bg-[#1A1A1A]/5 dark:hover:bg-[#EBE9E4]/5"
          >
            <Menu size={24} />
          </button>
          <span className="font-serif italic font-medium tracking-tighter text-[#1A1A1A] dark:text-[#EBE9E4] text-xl flex items-center gap-2">
            <span className="text-[#C1532F] not-italic text-lg">🧬</span> CellGuide
          </span>
        </div>
        
        <ContentArea step={currentStep} module={currentModule} isDark={isDark} />
      </main>

      <ChatWidget currentStep={currentStep} />
    </div>
  );
}
