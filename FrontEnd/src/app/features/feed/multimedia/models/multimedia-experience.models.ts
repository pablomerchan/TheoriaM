export type MultimediaSceneType =
  | 'cover'
  | 'introduction'
  | 'content'
  | 'highlights'
  | 'image-gallery'
  | 'quote'
  | 'comparison'
  | 'data'
  | 'conclusion'
  | 'ending';

export interface MultimediaScene {
  id: string;
  type: MultimediaSceneType;
  title: string;
  subtitle?: string;
  text?: string;
  image?: string;
  imageAlt?: string;
  duration: number;
  narration: string;
  animation: 'fade' | 'slide' | 'zoom';
  layout: 'cinematic' | 'split' | 'quote' | 'minimal';
  highlights?: string[];
}
