import React, { useState, useCallback } from 'react';
import { analyzeImage, generateImagePreview } from './services/geminiService';
import { AnalysisResult, ProcessStatus, LogEntry } from './types';
import { TerminalOutput } from './components/TerminalOutput';
import { SystemLog } from './components/SystemLog';

const App: React.FC = () => {
  const [status, setStatus] = useState<ProcessStatus>(ProcessStatus.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isHovering, setIsHovering] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) + "." + new Date().getMilliseconds().toString().padStart(3, '0');
    const id = Math.random().toString(36).substr(2, 9);
    setLogs(prev => [...prev, { id, timestamp, message, type }]);
  }, []);

  const getOptimalAspectRatio = (width: number, height: number): string => {
    const ratio = width / height;
    const differences = [
      { r: "1:1", val: 1, diff: Math.abs(ratio - 1) },
      { r: "4:3", val: 1.333, diff: Math.abs(ratio - 1.333) },
      { r: "3:4", val: 0.75, diff: Math.abs(ratio - 0.75) },
      { r: "16:9", val: 1.777, diff: Math.abs(ratio - 1.777) },
      { r: "9:16", val: 0.5625, diff: Math.abs(ratio - 0.5625) },
    ];
    differences.sort((a, b) => a.diff - b.diff);
    return differences[0].r;
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      
      // Reset state
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      setResult(null);
      setGeneratedPreview(null);
      setIsGeneratingPreview(false);
      setLogs([]); // Clear old logs on new upload
      
      // Determine Aspect Ratio
      const img = new Image();
      img.src = objectUrl;
      await new Promise((resolve) => { img.onload = resolve; });
      const optimalRatio = getOptimalAspectRatio(img.width, img.height);
      setAspectRatio(optimalRatio);

      addLog("Initializing NOCS kernel...", "info");
      addLog(`Input source detected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`, "info");
      addLog(`Dimensions: ${img.width}x${img.height} // Aspect Target: ${optimalRatio}`, "info");
      
      setStatus(ProcessStatus.ANALYZING);
      
      try {
        addLog("Establishing uplink with Gemini-3.5-Flash...", "warning");
        addLog("Starting semantic segmentation...", "info");
        
        // Artificial delay for effect (and to let logs print)
        await new Promise(r => setTimeout(r, 800));
        addLog("Extracting light vectors and texture maps...", "info");

        const analysis = await analyzeImage(file);
        
        addLog("Blueprint synthesis complete.", "success");
        setResult(analysis);
        setStatus(ProcessStatus.COMPLETE);

        // Trigger Preview Generation
        if (analysis.masterPrompt) {
          setIsGeneratingPreview(true);
          addLog("Initiating visual simulation protocol...", "warning");
          addLog(`Dispatching prompt to Gemini-2.5-Flash-Image [AR: ${optimalRatio}]...`, "info");
          
          try {
            const genImage = await generateImagePreview(analysis.masterPrompt, optimalRatio);
            setGeneratedPreview(genImage);
            addLog("Simulation Rendered Successfully.", "success");
          } catch (genError) {
             console.error(genError);
             addLog("Simulation failed: Connection terminated.", "error");
          } finally {
            setIsGeneratingPreview(false);
          }
        }

      } catch (error) {
        setStatus(ProcessStatus.ERROR);
        addLog(`Critical Failure: ${(error as Error).message}`, "error");
      }
    }
  };

  const resetSystem = () => {
    setStatus(ProcessStatus.IDLE);
    setResult(null);
    setPreviewUrl(null);
    setGeneratedPreview(null);
    setIsGeneratingPreview(false);
    setLogs([]);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-gray-200 p-4 md:p-8 relative selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Header */}
      <header className="mb-8 border-b border-cyan-900/30 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600 font-mono">
            NOCS
          </h1>
          <p className="text-xs md:text-sm text-cyan-700 uppercase tracking-[0.3em] font-mono mt-1">
            Neural Optic Cloning System // v2.6.2
          </p>
        </div>
        <div className="hidden md:block text-right">
             <div className="flex items-center gap-2 justify-end text-xs font-mono text-gray-500 mb-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                SYSTEM ONLINE
             </div>
             <div className="text-[10px] text-gray-700 font-mono">
               SECURE CONNECTION ESTABLISHED
             </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full max-w-7xl mx-auto">
        
        {/* Left Column: Input & Preview */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Dropzone */}
          <div 
            className={`
              relative border-2 border-dashed transition-all duration-300 rounded-sm h-64 md:h-80 flex flex-col items-center justify-center overflow-hidden
              ${status === ProcessStatus.ANALYZING ? 'border-cyan-500/50 bg-cyan-900/10' : 
                isHovering ? 'border-cyan-400 bg-cyan-900/20' : 'border-gray-800 bg-gray-900/30'}
            `}
            onDragOver={(e) => { e.preventDefault(); setIsHovering(true); }}
            onDragLeave={() => setIsHovering(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsHovering(false);
              const files = e.dataTransfer.files;
              if (files && files.length > 0) {
                 const fileInput = document.getElementById('file-upload') as HTMLInputElement;
                 if (fileInput) {
                     const dataTransfer = new DataTransfer();
                     dataTransfer.items.add(files[0]);
                     fileInput.files = dataTransfer.files;
                     // Trigger change manually
                     const event = { target: { files: fileInput.files } } as React.ChangeEvent<HTMLInputElement>;
                     handleFileChange(event);
                 }
              }
            }}
          >
            {previewUrl ? (
              <>
                <img 
                  src={previewUrl} 
                  alt="Target" 
                  className="absolute inset-0 w-full h-full object-contain p-2 z-10" 
                />
                 {/* Scanning Overlay */}
                {status === ProcessStatus.ANALYZING && (
                  <div className="absolute inset-0 z-20 bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent h-[10%] w-full animate-[scan_2s_ease-in-out_infinite] border-b border-cyan-400/50"></div>
                )}
                {/* Grid Overlay */}
                <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" 
                     style={{backgroundImage: 'linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)', backgroundSize: '20px 20px'}}>
                </div>
                
                {status !== ProcessStatus.ANALYZING && (
                   <button 
                     onClick={resetSystem}
                     className="absolute top-4 right-4 z-30 bg-black/80 text-red-500 border border-red-500/50 px-2 py-1 text-xs font-mono hover:bg-red-900/50"
                   >
                     RESET_INPUT
                   </button>
                )}
              </>
            ) : (
              <label htmlFor="file-upload" className="flex flex-col items-center justify-center cursor-pointer w-full h-full z-10 p-6 text-center">
                <div className="w-16 h-16 border border-cyan-800 rounded-full flex items-center justify-center mb-4 text-cyan-600 group-hover:text-cyan-400 group-hover:border-cyan-400 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <span className="text-cyan-500 font-mono text-lg mb-2">INITIATE UPLOAD</span>
                <span className="text-gray-500 text-xs font-mono max-w-xs">DRAG & DROP OR CLICK TO SELECT SOURCE IMAGE</span>
                <input 
                  id="file-upload" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          {/* System Log */}
          <div className="flex-grow min-h-[200px]">
             <SystemLog logs={logs} />
          </div>

        </div>

        {/* Right Column: Analysis Output */}
        <div className="lg:col-span-7 relative min-h-[500px] border border-gray-900 bg-[#050505] p-6 rounded-sm shadow-2xl">
           
           {/* Decorative Corners */}
           <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-600"></div>
           <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-600"></div>
           <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-600"></div>
           <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-600"></div>

           {status === ProcessStatus.IDLE && (
              <div className="h-full flex items-center justify-center text-gray-800 font-mono flex-col gap-4">
                 <div className="w-24 h-24 border border-gray-800 rounded-full flex items-center justify-center animate-pulse">
                    <div className="w-20 h-20 border border-gray-800 rounded-full flex items-center justify-center">
                       <div className="w-2 h-2 bg-gray-800 rounded-full"></div>
                    </div>
                 </div>
                 <p className="tracking-widest text-sm">AWAITING INPUT_</p>
              </div>
           )}

           {status === ProcessStatus.ANALYZING && (
              <div className="h-full flex items-center justify-center flex-col">
                 <div className="font-mono text-cyan-500 text-xl animate-pulse mb-4">PROCESSING DATA STREAM...</div>
                 <div className="w-64 h-2 bg-gray-900 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-600 animate-[progress_2s_ease-in-out_infinite] w-1/2"></div>
                 </div>
                 <div className="mt-8 grid grid-cols-3 gap-2 opacity-50">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="w-2 h-2 bg-cyan-800 animate-pulse" style={{animationDelay: `${i * 0.1}s`}}></div>
                    ))}
                 </div>
              </div>
           )}

           {status === ProcessStatus.COMPLETE && result && (
              <TerminalOutput 
                result={result} 
                generatedPreview={generatedPreview} 
                isGeneratingPreview={isGeneratingPreview} 
              />
           )}
           
           {status === ProcessStatus.ERROR && (
             <div className="h-full flex items-center justify-center text-red-500 font-mono">
               <div className="text-center">
                 <h2 className="text-2xl mb-2">SYSTEM FAILURE</h2>
                 <p className="text-sm text-red-800">UNABLE TO COMPLETE SEQUENCE</p>
                 <button onClick={resetSystem} className="mt-4 border border-red-900 px-4 py-2 hover:bg-red-900/20">REBOOT SYSTEM</button>
               </div>
             </div>
           )}
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 text-center text-[10px] text-gray-700 font-mono uppercase tracking-widest">
         NOCS Protocol v2.6.2 | Powered by Google Gemini-3.5-Flash | Restricted Access
      </footer>
      
      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
        @keyframes progress {
          0% { margin-left: -50%; }
          100% { margin-left: 100%; }
        }
      `}</style>
    </div>
  );
};

export default App;