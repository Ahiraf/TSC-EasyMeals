import React from 'react';
import { GalleryCategory } from '@/types/gallery';
import { galleryCategories } from '@/data/galleryData';
import { Badge } from '@/components/ui/badge';

interface CategoryFiltersProps {
  activeCategory: GalleryCategory | 'all';
  onCategoryChange: (category: GalleryCategory | 'all') => void;
}

const CategoryFilters: React.FC<CategoryFiltersProps> = ({ 
  activeCategory, 
  onCategoryChange 
}) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <h3 className="font-semibold text-gray-900 mb-3">Categories</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {/* All Categories */}
        <button
          onClick={() => onCategoryChange('all')}
          className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200 ${
            activeCategory === 'all'
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-gray-200 hover:border-gray-300 text-gray-700'
          }`}
        >
          <span className="text-2xl">📸</span>
          <span className="text-sm font-medium">All</span>
        </button>

        {/* Individual Categories */}
        {galleryCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => onCategoryChange(category.id)}
            className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200 ${
              activeCategory === category.id
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            }`}
          >
            <span className="text-2xl">{category.icon}</span>
            <span className="text-sm font-medium text-center">{category.name}</span>
          </button>
        ))}
      </div>

      {/* Active category description */}
      {activeCategory !== 'all' && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          {(() => {
            const category = galleryCategories.find(c => c.id === activeCategory);
            if (!category) return null;
            
            return (
              <div className="text-sm text-gray-600">
                <p className="font-medium text-gray-900 mb-1">{category.name}</p>
                <p>{category.description}</p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default CategoryFilters;
