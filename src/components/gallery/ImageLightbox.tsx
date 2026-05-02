import React, { useState, useEffect } from 'react';
import { GalleryImage } from '@/types/gallery';
import { Button } from '@/components/ui/button';
import { X, ChevronLeft, ChevronRight, Download, Calendar } from 'lucide-react';

interface ImageLightboxProps {
  image: GalleryImage | null;
  images: GalleryImage[];
  isOpen: boolean;
  onClose: () => void;
}

const ImageLightbox: React.FC<ImageLightboxProps> = ({ image, images, isOpen, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const getCampusLogo = (campus: string) => {
    const logos = {
      'BUET': '/image/gallery/buet-logo.png',
      'CUET': '/image/gallery/cuet-logo.png', 
      'KUET': '/image/gallery/kuet-logo.png',
      'RUET': '/image/gallery/ruet-logo.png'
    };
    return logos[campus as keyof typeof logos];
  };

  useEffect(() => {
    if (image) {
      const index = images.findIndex(img => img.id === image.id);
      setCurrentIndex(index);
    }
  }, [image, images]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          navigateImage(-1);
          break;
        case 'ArrowRight':
          navigateImage(1);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const navigateImage = (direction: number) => {
    const newIndex = currentIndex + direction;
    if (newIndex >= 0 && newIndex < images.length) {
      setCurrentIndex(newIndex);
    }
  };

  const handleDownload = () => {
    const currentImage = images[currentIndex];
    if (currentImage) {
      const link = document.createElement('a');
      link.href = currentImage.url;
      link.download = `${currentImage.id}.jpg`;
      link.target = '_blank';
      link.click();
    }
  };

  if (!isOpen || !image) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
      {/* Background overlay */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Main content */}
      <div className="relative w-full h-full flex items-center justify-center p-4">
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
        >
          <X className="h-6 w-6" />
        </Button>

        {/* Navigation buttons */}
        {currentIndex > 0 && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigateImage(-1)}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-8 w-8" />
          </Button>
        )}

        {currentIndex < images.length - 1 && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigateImage(1)}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-8 w-8" />
          </Button>
        )}

        {/* Image container */}
        <div className="relative max-w-6xl max-h-[80vh] mx-auto">
          <img
            src={images[currentIndex].url}
            alt={images[currentIndex].caption}
            className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
          />
        </div>

        {/* Image info panel */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 text-white/80 text-sm mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg overflow-hidden bg-white/20 border border-white/30 flex items-center justify-center">
                  <img 
                    src={getCampusLogo(images[currentIndex].campus)} 
                    alt={`${images[currentIndex].campus} logo`}
                    className="w-4 h-4 object-contain"
                    onError={(e) => {
                      // Fallback to text if image fails to load
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.innerHTML = `<span class="text-xs font-bold text-white">${images[currentIndex].campus[0]}</span>`;
                    }}
                  />
                </div>
                <span>{images[currentIndex].campus}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{new Date(images[currentIndex].date).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownload}
                className="bg-white/20 text-white hover:bg-white/30 border-white/30"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>

        {/* Image counter */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          {currentIndex + 1} / {images.length}
        </div>
      </div>
    </div>
  );
};

export default ImageLightbox;
