import React, { useState, useEffect } from 'react';
import { AnalysisResult } from '../types';

interface TerminalOutputProps {
  result: AnalysisResult;
  generatedPreview: string | null;
  isGeneratingPreview: boolean;
}

const TypewriterText: React.FC<{ text: string; speed?: number; delay?: number }> = ({ text, speed = 10, delay = 0 }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const startTyping = () => {
      let index = 0;
      const intervalId = setInterval(() => {
        setDisplayedText((prev) => prev + text.charAt(index));
        index++;
        if (index >= text.length) {
          clearInterval(intervalId);
        }
      }, speed);
    };

    if (delay > 0) {
      timeoutId = setTimeout(startTyping, delay);
    } else {
      startTyping();
    }

    return () => {
      clearTimeout(timeoutId);
    };
  }, [text, speed, delay]);

  return <span>{displayedText}</span>;
};

export const TerminalOutput: React.FC<TerminalOutputProps> = ({ result, generatedPreview, isGeneratingPreview }) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedNegative, setCopiedNegative] = useState(false);

  const copyToClipboard = (text: string, setCopied: (val: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Visual Analysis */}
      <div className="border border-cyan-900/50 bg-black/40 p-4 rounded-sm relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-900 via-cyan-500 to-cyan-900 opacity-50"></div>
        <h3 className="text-cyan-400 font-mono text-sm tracking-widest mb-2 uppercase flex items-center gap-2">
          <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></span>
          SEC_01 // VISUAL_ANALYSIS
        </h3>
        <p className="text-gray-300 font-mono text-sm leading-relaxed whitespace-pre-wrap">
          <TypewriterText text={result.visualAnalysis} speed={5} />
        </p>
      </div>

      {/* Texture & Material Physics */}
      <div className="border border-purple-900/50 bg-black/40 p-4 rounded-sm relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-900 via-purple-500 to-purple-900 opacity-50"></div>
        <h3 className="text-purple-400 font-mono text-sm tracking-widest mb-2 uppercase flex items-center gap-2">
          <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
          SEC_02 // TEXTURE_PHYSICS
        </h3>
        <p className="text-gray-300 font-mono text-sm leading-relaxed whitespace-pre-wrap">
          <TypewriterText text={result.textureAnalysis} speed={5} delay={500} />
        </p>
      </div>

      {/* Master Prompt */}
      <div className="border border-green-900/50 bg-black/40 p-4 rounded-sm relative group hover:border-green-500/50 transition-colors">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-900 via-green-500 to-green-900 opacity-50"></div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-green-400 font-mono text-sm tracking-widest uppercase flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            SEC_03 // MASTER_REPLICATION_PROMPT
          </h3>
          <button 
            onClick={() => copyToClipboard(result.masterPrompt, setCopiedPrompt)}
            className="text-xs bg-green-900/20 text-green-400 px-2 py-1 border border-green-800 hover:bg-green-500 hover:text-black transition-all font-mono uppercase"
          >
            {copiedPrompt ? 'COPIED' : 'COPY_DATA'}
          </button>
        </div>
        <div className="bg-black/60 p-3 border border-green-900/30 rounded font-mono text-sm text-green-100 shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]">
           <TypewriterText text={result.masterPrompt} speed={2} delay={1000} />
        </div>
      </div>

      {/* Negative Prompt */}
      <div className="border border-red-900/50 bg-black/40 p-4 rounded-sm relative group hover:border-red-500/50 transition-colors">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-900 via-red-500 to-red-900 opacity-50"></div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-red-400 font-mono text-sm tracking-widest uppercase flex items-center gap-2">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            SEC_04 // NEGATIVE_PROMPT
          </h3>
          <button 
            onClick={() => copyToClipboard(result.negativePrompt, setCopiedNegative)}
            className="text-xs bg-red-900/20 text-red-400 px-2 py-1 border border-red-800 hover:bg-red-500 hover:text-black transition-all font-mono uppercase"
          >
            {copiedNegative ? 'COPIED' : 'COPY_DATA'}
          </button>
        </div>
        <div className="bg-black/60 p-3 border border-red-900/30 rounded font-mono text-xs text-red-100/80 shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]">
            <TypewriterText text={result.negativePrompt} speed={2} delay={1500} />
        </div>
      </div>

      {/* Confidence Score */}
      <div className="border border-amber-900/50 bg-black/40 p-4 rounded-sm relative flex items-center justify-between">
         <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-amber-900 via-amber-500 to-amber-900 opacity-50"></div>
         <h3 className="text-amber-400 font-mono text-sm tracking-widest uppercase pl-4">
           SEC_05 // PREDICTED_ACCURACY
         </h3>
         <div className="text-2xl font-bold font-mono text-amber-500 tracking-tighter">
            <TypewriterText text={result.confidenceScore} speed={50} delay={2000} />
         </div>
      </div>
      
      {/* Simulation Preview */}
      {(generatedPreview || isGeneratingPreview) && (
        <div className="border border-blue-900/50 bg-black/40 p-4 rounded-sm relative flex flex-col gap-4">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-900 via-blue-500 to-blue-900 opacity-50"></div>
            <h3 className="text-blue-400 font-mono text-sm tracking-widest uppercase flex items-center gap-2">
              <span className={`w-2 h-2 bg-blue-500 rounded-full ${isGeneratingPreview ? 'animate-ping' : ''}`}></span>
              SEC_06 // SIMULATION_PREVIEW
            </h3>
            
            <div className="w-full aspect-square md:aspect-video bg-black/60 border border-blue-900/30 rounded overflow-hidden flex items-center justify-center relative">
                {isGeneratingPreview ? (
                    <div className="flex flex-col items-center gap-2 text-blue-500/70">
                        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
                        <span className="font-mono text-xs tracking-widest animate-pulse">RENDERING...</span>
                    </div>
                ) : generatedPreview ? (
                    <img src={generatedPreview} alt="Generated Simulation" className="w-full h-full object-cover" />
                ) : (
                    <span className="font-mono text-xs text-gray-700">NO DATA</span>
                )}
                
                {/* Grid Overlay for aesthetics */}
                <div className="absolute inset-0 pointer-events-none opacity-20" 
                     style={{backgroundImage: 'linear-gradient(rgba(59, 130, 246, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.1) 1px, transparent 1px)', backgroundSize: '20px 20px'}}>
                </div>
            </div>
            {generatedPreview && (
                <div className="text-[10px] text-blue-500/50 font-mono text-right uppercase">
                    GEMINI-2.5-FLASH-IMAGE // LOW_LATENCY_RENDER
                </div>
            )}
        </div>
      )}

    </div>
  );
};