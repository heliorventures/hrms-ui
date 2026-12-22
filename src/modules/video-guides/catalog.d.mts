export interface VideoGuide {
  id: string;
  title: string;
  feature: string;
  description: string;
  keywords: string[];
  durationSeconds: number;
  src: string;
  poster?: string;
  disclosure: 'demo' | 'sample-payroll' | 'simulated-gps';
  updatedAt: string;
  captionSrc?: string;
  transcript?: string[];
  contentVersion?: string;
  taskId?: string;
  language?: 'en';
  sourceRun?: string;
  recordedAt?: string;
}

export interface VideoGuideCatalog {
  schemaVersion: 1;
  updatedAt: string;
  videos: VideoGuide[];
}

export function parseVideoGuideCatalog(value: unknown): VideoGuideCatalog;
