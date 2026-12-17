export type CourtImage = {
  src: string;
  alt: string;
};

export type Court = {
  id: string;
  name: string;
  sport: string;
  hourlyPrice: number;
  description: string;
  images: CourtImage[];
};