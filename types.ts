
export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label?: string;
  id: string;
}

export interface ProcessedSticker {
  id: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
  sizeKB: number;
  type: 'main' | 'cover';
  mimeType: 'image/png' | 'image/gif';
}

export interface VideoJob {
  id: string;
  file: File;
  status: 'pending' | 'done';
  result?: ProcessedSticker; // The generated GIF
}

export enum AppState {
  UPLOAD = 'UPLOAD',
  ANALYZING = 'ANALYZING',
  EDITOR = 'EDITOR',
  VIDEO_QUEUE = 'VIDEO_QUEUE',
  BG_REMOVE_EDITOR = 'BG_REMOVE_EDITOR',
  EXPORT = 'EXPORT',
  GENERATOR = 'GENERATOR', // New State for Generator UI
}

export type AppMode = 'IMAGE_SHEET' | 'VIDEO_GIF' | 'BG_REMOVAL' | 'GENERATE_STICKERS';
export type ExportFormat = 'WECHAT' | 'HD' | 'ULTRA';

export const TARGET_MAIN_SIZE = 240;
