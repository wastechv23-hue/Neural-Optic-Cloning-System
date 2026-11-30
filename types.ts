export interface AnalysisResult {
  visualAnalysis: string;
  textureAnalysis: string;
  masterPrompt: string;
  negativePrompt: string;
  confidenceScore: string;
}

export enum ProcessStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}