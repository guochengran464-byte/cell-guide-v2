import React, { useState } from "react";
import { ChevronDown, ChevronRight, Moon, Sun, Menu, X } from "lucide-react";
import { modules } from "../data/modules";
import { clsx } from "clsx";

interface SidebarProps {
  currentStepId: string | null;
  onStepSelect: (stepId: string) => void;
  isDark: boolean;
  toggleDark: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function Sidebar({ currentStepId, onStepSelect, isDark, toggleDark, isOpen, setIsOpen }: SidebarProps) {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    "module-1": true,
  });

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={clsx(
          "fixed top-0 left-0 h-full w-72 flex flex-col transition-transform duration-300 z-50",
          "bg-[#FDFCF9] border-r border-[#1A1A1A]/20 dark:bg-[#1A1A1A] dark:border-[#FDFCF9]/10",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="p-4 flex items-center justify-between border-b border-[#1A1A1A]/20 dark:border-[#FDFCF9]/10">
          <h1 className="text-2xl font-serif italic tracking-tighter text-[#1A1A1A] dark:text-[#EBE9E4] flex items-center gap-2">
            <span className="text-[#C1532F] not-italic text-lg">🧬</span> CellGuide
          </h1>
          <button className="md:hidden text-[#1A1A1A] dark:text-[#EBE9E4]" onClick={() => setIsOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-0 space-y-0 text-sm">
          {modules.map((m) => (
            <div key={m.id} className="mb-0">
              <button
                onClick={() => toggleModule(m.id)}
                className="w-full flex items-center justify-between px-4 py-3 text-[10px] uppercase tracking-widest font-sans font-bold rounded-none text-[#1A1A1A] dark:text-[#EBE9E4] hover:bg-[#1A1A1A]/5 dark:hover:bg-[#EBE9E4]/5 transition-colors border-b border-[#1A1A1A]/10 dark:border-[#EBE9E4]/5"
              >
                <div className="flex items-center gap-2">
                  {m.title}
                </div>
                {expandedModules[m.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              
              {expandedModules[m.id] && (
                <div className="flex flex-col bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/5">
                  {m.steps.map((step) => (
                    <button
                      key={step.id}
                      onClick={() => {
                        onStepSelect(step.id);
                        if (window.innerWidth < 768) setIsOpen(false);
                      }}
                      className={clsx(
                        "w-full text-left pl-8 pr-4 py-2.5 text-xs font-serif transition-colors border-l-4",
                        currentStepId === step.id 
                          ? "text-[#C1532F] font-bold italic border-[#C1532F] dark:border-[#C1532F] bg-[#1A1A1A]/10 dark:bg-[#EBE9E4]/10" 
                          : "text-[#1A1A1A] dark:text-[#EBE9E4] border-transparent hover:text-[#1A1A1A] dark:hover:text-[#FDFCF9] hover:bg-[#1A1A1A]/10 dark:hover:bg-[#EBE9E4]/10"
                      )}
                    >
                      {step.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-[#1A1A1A]/20 dark:border-[#FDFCF9]/10">
          <button
            onClick={toggleDark}
            className="flex items-center justify-center w-full gap-2 px-3 py-3 text-[10px] uppercase tracking-widest font-sans font-bold text-[#1A1A1A] bg-transparent border border-[#1A1A1A] rounded-none hover:bg-[#1A1A1A] hover:text-[#FDFCF9] dark:text-[#EBE9E4] dark:border-[#EBE9E4] dark:hover:bg-[#EBE9E4] dark:hover:text-[#1A1A1A] transition-colors"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </aside>
    </>
  );
}
