export interface GalleryImage {
  id: string;
  url: string;
  caption: string;
  category: GalleryCategory;
  campus: University;
  date: string;
  photographer?: string;
  tags: string[];
}

export type University = 'BUET' | 'CUET' | 'KUET' | 'RUET';

export type GalleryCategory = 
  | 'events'
  | 'student-life'
  | 'campus-life'
  | 'tsc-moments'
  | 'graduation'
  | 'sports'
  | 'cultural'
  | 'academic';

export interface CampusInfo {
  id: University;
  name: string;
  fullName: string;
  location: string;
  tscName: string;
  description: string;
  totalImages: number;
}
