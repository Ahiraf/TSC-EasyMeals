import React, { useState } from 'react';
import { GalleryImage } from '@/types/gallery';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar } from 'lucide-react';

interface GalleryImageCardProps {
  image: GalleryImage;
  onImageClick: (image: GalleryImage) => void;
}

const GalleryImageCard: React.FC<GalleryImageCardProps> = ({ image, onImageClick }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Card 
      className="group overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onImageClick(image)}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={image.url}
          alt={image.caption}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        
        {/* Overlay on hover */}
        <div className={`absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <h3 className="font-semibold text-sm mb-1 line-clamp-2">{image.caption}</h3>
          </div>
        </div>
      </div>

      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg overflow-hidden bg-white border border-gray-200 flex items-center justify-center">
              <div className="w-10 h-10 bg-navy rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-xl">{image.campus[0]}</span>
              </div>
            </div>
            <span className="text-sm font-medium text-gray-900">{image.campus}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            <span>{new Date(image.date).toLocaleDateString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default GalleryImageCard;
