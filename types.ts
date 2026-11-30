export enum AppState {
  INTRO = 'INTRO',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ERROR = 'ERROR'
}

export interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
  isSpeaking: boolean; // True if AI is speaking
}

export interface BlobData {
  data: string;
  mimeType: string;
}