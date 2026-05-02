import React from 'react';
import { University, CampusInfo } from '@/types/gallery';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users } from 'lucide-react';

interface CampusTabsProps {
  campuses: CampusInfo[];
  activeCampus: University;
  onCampusChange: (campus: University) => void;
}

const CampusTabs: React.FC<CampusTabsProps> = ({ 
  campuses, 
  activeCampus, 
  onCampusChange 
}) => {
  const getCampusLogo = (campusId: University) => {
    const logos = {
      'BUET': '/image/gallery/buet-logo.png',
      'CUET': '/image/gallery/cuet-logo.png', 
      'KUET': '/image/gallery/kuet-logo.png',
      'RUET': '/image/gallery/ruet-logo.png'
    };
    return logos[campusId];
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
      <div className="flex flex-wrap gap-2">
        {/* Individual Campus Tabs */}
        {campuses.map((campus) => (
          <button
            key={campus.id}
            onClick={() => onCampusChange(campus.id)}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              activeCampus === campus.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-white border border-gray-200 flex items-center justify-center">
                <img 
                  src={getCampusLogo(campus.id)} 
                  alt={`${campus.name} logo`}
                  className="w-6 h-6 object-contain"
                  onError={(e) => {
                    // Fallback to text if image fails to load
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.parentElement!.innerHTML = `<span class="text-xs font-bold text-primary">${campus.name[0]}</span>`;
                  }}
                />
              </div>
              <div className="text-left">
                <div className="font-medium">{campus.name}</div>
                <div className="text-xs opacity-80">{campus.totalImages} photos</div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Campus Info */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        {(() => {
          const campus = campuses.find(c => c.id === activeCampus);
          if (!campus) return null;
          
          return (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{campus.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{campus.fullName}</span>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {campus.tscName}
              </Badge>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default CampusTabs;
