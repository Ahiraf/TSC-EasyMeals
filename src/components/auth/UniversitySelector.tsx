import { GraduationCap } from 'lucide-react';
import { University } from '@/types';
import { universities } from '@/data/mockData';
import { cn } from '@/lib/utils';

const BUET_LOGO = '/image/gallery/buet-logo.png';
const CUET_LOGO = '/image/gallery/cuet-logo.png';
const KUET_LOGO = '/image/gallery/kuet-logo.png';
const RUET_LOGO = '/image/gallery/ruet-logo.png';

interface UniversitySelectorProps {
  selected: University | null;
  onSelect: (university: University) => void;
}

const universityColors: Record<University, string> = {
  'BUET': 'from-blue-500 to-blue-600',
  'CUET': 'from-green-500 to-green-600',
  'KUET': 'from-purple-500 to-purple-600',
  'RUET': 'from-red-500 to-red-600',
};

const UniversitySelector = ({ selected, onSelect }: UniversitySelectorProps) => {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-foreground">Select Your University</label>
      <div className="grid grid-cols-2 gap-3">
        {universities.map((uni) => (
          <button
            key={uni.id}
            onClick={() => onSelect(uni.id)}
            className={cn(
              "relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 group",
              selected === uni.id
                ? "border-primary bg-coral-light"
                : "border-border hover:border-primary/50 hover:bg-muted"
            )}
          >
            <div className={cn(
              "flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br text-primary-foreground transition-transform group-hover:scale-110 overflow-hidden p-1",
              universityColors[uni.id]
            )}>
              {uni.id === 'BUET' ? (
                <img src={BUET_LOGO} alt="BUET" className="w-full h-full object-contain" />
              ) : uni.id === 'CUET' ? (
                <img src={CUET_LOGO} alt="CUET" className="w-full h-full object-contain" />
              ) : uni.id === 'KUET' ? (
                <img src={KUET_LOGO} alt="KUET" className="w-full h-full object-contain" />
              ) : uni.id === 'RUET' ? (
                <img src={RUET_LOGO} alt="RUET" className="w-full h-full object-contain" />
              ) : (
                <GraduationCap className="w-6 h-6" />
              )}
            </div>
            <span className="font-semibold text-foreground">{uni.name}</span>
            {selected === uni.id && (
              <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default UniversitySelector;
