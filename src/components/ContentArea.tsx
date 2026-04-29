import React, { useState } from "react";
import { StepData, ModuleData } from "../data/modules";
import { CodeBlock } from "./CodeBlock";
import { ChevronDown, ChevronRight, AlertCircle, Lightbulb, Info, BarChart2 } from "lucide-react";
import { clsx } from "clsx";
import ReactMarkdown from "react-markdown";

interface ContentAreaProps {
  step: StepData | null;
  module: ModuleData | null;
  isDark: boolean;
}

export function ContentArea({ step, module, isDark }: ContentAreaProps) {
  if (!step || !module) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 p-8 h-full">
        <div className="text-6xl mb-4">🧬</div>
        <h2 className="text-2xl font-bold mb-2 text-slate-700 dark:text-slate-200">欢迎使用 CellGuide</h2>
        <p className="max-w-md text-center">
          您的单细胞多组学分析助手。请在左侧选择一个分析步骤开始。
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-4xl mx-auto w-full p-4 md:p-12 xl:p-16 pb-32">
      {/* Breadcrumb */}
      <div className="text-[10px] uppercase tracking-[0.2em] font-sans font-bold text-[#C1532F] mb-6 flex items-baseline gap-2">
        <span>{module.title}</span>
        <span className="opacity-50">/</span>
        <span className="text-[#1A1A1A] dark:text-[#EBE9E4] opacity-70">{step.title}</span>
      </div>

      <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif tracking-tighter mb-12 text-[#1A1A1A] dark:text-[#EBE9E4] leading-[1.1]">
        {step.title}
      </h1>

      <div className="space-y-12">
        {/* 1. Summary */}
        <section>
          <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3">
            I. 一句话概括 / Overview
          </h2>
          <p className="text-sm leading-relaxed opacity-90 font-sans text-[#1A1A1A] dark:text-[#EBE9E4]">
            {step.summary}
          </p>
        </section>

        {/* 2. Reason */}
        <section>
          <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
            II. 为什么要做这一步 / Rationale
          </h2>
          <p className="text-sm leading-relaxed opacity-90 font-sans text-[#1A1A1A] dark:text-[#EBE9E4]">
            {step.reason}
          </p>
        </section>

        {/* 3. Code */}
        {step.code && (
          <section>
            <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
              III. 完整代码 / Implementation
            </h2>
            <CodeBlock code={step.code} language={step.language} isDark={isDark} />
          </section>
        )}

        {/* 4. Parameters */}
        {step.parameters.length > 0 && (
          <section>
            <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
              IV. 参数详解 / Parameters
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-sans mb-4">
                <thead className="text-[9px] uppercase tracking-widest border-b border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 text-[#1A1A1A] dark:text-[#EBE9E4]">
                  <tr>
                    <th className="px-2 py-3 font-bold opacity-70">参数</th>
                    <th className="px-2 py-3 font-bold opacity-70">推荐值</th>
                    <th className="px-2 py-3 font-bold opacity-70">作用</th>
                    <th className="px-2 py-3 font-bold opacity-70">怎么决定要不要改</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1A1A]/10 dark:divide-[#EBE9E4]/10 text-[#1A1A1A] dark:text-[#EBE9E4]">
                  {step.parameters.map((p, idx) => (
                    <tr key={idx} className="group hover:bg-[#1A1A1A]/5 dark:hover:bg-[#EBE9E4]/5 transition-colors">
                      <td className="px-2 py-3 font-mono text-[11px] text-[#C1532F] whitespace-nowrap">{p.name}</td>
                      <td className="px-2 py-3 font-medium opacity-90">{p.recommended}</td>
                      <td className="px-2 py-3 opacity-90">{p.role}</td>
                      <td className="px-2 py-3 opacity-70">{p.whenToChange}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 5. Plots */}
        {step.plots.length > 0 && (
          <section>
            <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
              V. 产出的图 / Visualization
            </h2>
            <ul className="space-y-0 border-t border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20">
              {step.plots.map((plot, idx) => (
                <li key={idx} className="flex gap-4 border-b border-[#1A1A1A]/10 dark:border-[#EBE9E4]/10 py-4">
                  <div className="text-[9px] uppercase tracking-widest font-sans font-bold text-[#C1532F] shrink-0 w-8">
                    Fig. {idx + 1}
                  </div>
                  <div className="markdown-body text-sm flex-1 opacity-90">
                    <ReactMarkdown>{plot.description}</ReactMarkdown>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 6. Errors */}
        {step.errors.length > 0 && (
          <section>
            <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
              VI. 常见报错与解决 / Troubleshooting
            </h2>
            <div className="space-y-4">
              {step.errors.map((err, idx) => (
                <div key={idx} className="relative group p-6 border border-[#1A1A1A]/20 dark:border-[#EBE9E4]/20 bg-[#FDFCF9] dark:bg-[#1A1A1A]">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#C1532F]"></div>
                  <p className="font-mono text-xs font-bold text-[#1A1A1A] dark:text-[#EBE9E4] mb-3 tracking-tight">
                    {err.message}
                  </p>
                  <div className="text-sm space-y-2 opacity-90">
                    <p className="text-[#1A1A1A] dark:text-[#EBE9E4]"><span className="font-bold opacity-70">原因 / CAUSE: </span>{err.reason}</p>
                    <div className="text-[#1A1A1A] dark:text-[#EBE9E4] flex items-start gap-1"><span className="font-bold opacity-70 shrink-0">解决 / SOLUTION: </span>
                      <ReactMarkdown components={{ p: ({node, ...props}) => <span {...props} />, code: ({node, ...props}) => <code className="bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/10 px-1 py-0.5 rounded-sm text-[#C1532F] font-mono text-[11px]" {...props} /> }}>{err.solution}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. Tips */}
        {step.tips.length > 0 && (
          <section>
            <h2 className="text-[10px] uppercase font-sans font-bold tracking-[0.2em] text-[#C1532F] mb-3 mt-10">
              VII. 萌新小贴士 / Notes
            </h2>
            <ul className="space-y-3">
              {step.tips.map((tip, idx) => {
                const isWarning = tip.startsWith("⚠️");
                const isIdea = tip.startsWith("💡");
                const content = tip.replace(/^(⚠️|💡)\s*/, "");
                
                return (
                  <li key={idx} className="flex gap-4 items-start text-[#1A1A1A] dark:text-[#EBE9E4] opacity-90">
                    <span className="text-[9px] uppercase tracking-widest font-sans font-bold text-[#C1532F] shrink-0 mt-0.5">
                      {isWarning ? "WARN." : isIdea ? "TIP." : "NOTE."}
                    </span>
                    <div className="text-sm leading-relaxed flex-1">
                      <ReactMarkdown components={{ p: ({node, ...props}) => <span {...props} />, code: ({node, ...props}) => <code className="bg-[#1A1A1A]/5 dark:bg-[#EBE9E4]/10 px-1 py-0.5 rounded-sm text-[#C1532F] font-mono text-[11px]" {...props} /> }}>{content}</ReactMarkdown>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
