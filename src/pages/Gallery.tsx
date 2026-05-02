import React, { useState, useMemo, useEffect } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CampusTabs from '@/components/gallery/CampusTabs';
import GalleryImageCard from '@/components/gallery/GalleryImageCard';
import ImageLightbox from '@/components/gallery/ImageLightbox';
import { Button } from '@/components/ui/button';
import {
  Search,
  Grid,
  List,
} from 'lucide-react';
import { campuses } from '@/data/galleryData';
import { GalleryImage, University } from '@/types/gallery';
import { galleryApi } from '@/lib/api';
import { toast } from 'sonner';

const cuetFeaturedImages: GalleryImage[] = [
  {
    id: 'cuet-featured-1',
    url: '/image/gallery/cuet-1.jpeg',
    caption: 'CUET TSC Cafeteria',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['tsc', 'cafeteria', 'cuet'],
  },
  {
    id: 'cuet-featured-2',
    url: '/image/gallery/cuet-2.jpeg',
    caption: 'CUET Walkway',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['walkway', 'campus', 'cuet'],
  },
  {
    id: 'cuet-featured-3',
    url: '/image/gallery/cuet-3.jpeg',
    caption: 'CUET Institute Building',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['architecture', 'institute', 'cuet'],
  },
  {
    id: 'cuet-featured-4',
    url: '/image/gallery/cuet-4.jpeg',
    caption: 'CUET Monument',
    category: 'cultural',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['monument', 'heritage', 'cuet'],
  },
];

const Gallery: React.FC = () => {
  const [activeCampus, setActiveCampus] = useState<University>('BUET');
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [images, setImages] = useState<GalleryImage[]>([]);

  useEffect(() => {
    const loadImages = async () => {
      try {
        const response = await galleryApi.list();
        const apiImages = response.images.map((image) => ({
          id: image.id,
          url: image.url,
          caption: image.caption,
          category: image.category as GalleryImage['category'],
          campus: image.campus,
          date: image.date,
          photographer: image.photographer,
          tags: image.tags || [],
        }));

        const existingUrls = new Set(apiImages.map((image) => image.url));
        const uniqueCuetImages = cuetFeaturedImages.filter((image) => !existingUrls.has(image.url));

        setImages([...apiImages, ...uniqueCuetImages]);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load gallery images');
        setImages(cuetFeaturedImages);
      }
    };

    loadImages();
  }, []);

  const filteredImages = useMemo(() => {
    const filtered = images.filter((img) => img.campus === activeCampus);
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return filtered;
  }, [activeCampus, images]);

  const handleImageClick = (image: GalleryImage) => {
    setSelectedImage(image);
    setIsLightboxOpen(true);
  };

  const handleLightboxClose = () => {
    setIsLightboxOpen(false);
    setSelectedImage(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <div className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                TSC Photo Gallery
              </h1>
              <p className="text-gray-600">
                Explore memorable moments from Teacher-Student Centres across engineering universities
              </p>
            </div>

          </div>
        </div>

        <div className="mb-6">
          <CampusTabs
            campuses={campuses}
            activeCampus={activeCampus}
            onCampusChange={setActiveCampus}
          />
        </div>

        <div className="flex-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {filteredImages.length} Photos Found
                </h2>
                <p className="text-sm text-gray-600">
                  {activeCampus}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {filteredImages.length > 0 ? (
            <div className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'space-y-4'
            }>
              {filteredImages.map((image) => (
                <GalleryImageCard
                  key={image.id}
                  image={image}
                  onImageClick={handleImageClick}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No photos found
              </h3>
              <p className="text-gray-600 mb-4">
                Try selecting a different campus
              </p>
            </div>
          )}
        </div>
      </div>

      <ImageLightbox
        image={selectedImage}
        images={filteredImages}
        isOpen={isLightboxOpen}
        onClose={handleLightboxClose}
      />

      <Footer />
    </div>
  );
};

export default Gallery;
