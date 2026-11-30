import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../types';

interface SystemLogProps {
  logs: LogEntry[];
}

export const SystemLog: React.FC<SystemLogProps> = ({ logs }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="h-48 md:h-full border border-gray-800 bg-black/80 font-mono text-xs p-3 overflow-y-auto rounded-sm relative">
       <div className="sticky top-0 bg-black/90 pb-2 mb-2 border-b border-gray-800 text-gray-500 uppercase tracking-widest text-[10px] flex justify-between">
          <span>System_Log</span>
          <span>v2.5.0-RC</span>
       </div>
       <div className="space-y-1">
         {logs.map((log) => (
           <div key={log.id} className="flex gap-2">
             <span className="text-gray-600">[{log.timestamp}]</span>
             <span className={`${
               log.type === 'error' ? 'text-red-500' :
               log.type === 'success' ? 'text-green-500' :
               log.type === 'warning' ? 'text-amber-500' :
               'text-cyan-600'
             }`}>
               {log.type === 'error' ? 'ERR' : log.type === 'success' ? 'OK' : 'INF'} ::
             </span>
             <span className="text-gray-400">{log.message}</span>
           </div>
         ))}
         <div ref={endRef} />
       </div>
    </div>
  );
};