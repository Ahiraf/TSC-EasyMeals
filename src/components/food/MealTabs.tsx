import { Coffee, Sun, Moon } from 'lucide-react';
import { MealType } from '@/types';
import { mealTimeRanges } from '@/data/mockData';
import { cn } from '@/lib/utils';

interface MealTabsProps {
  activeTab: MealType;
  onTabChange: (tab: MealType) => void;
  activeMealType: MealType;
}

const tabs: { id: MealType; label: string; icon: typeof Coffee; time: string }[] = [
  { id: 'breakfast', label: 'Breakfast', icon: Coffee, time: mealTimeRanges.breakfast },
  { id: 'lunch', label: 'Lunch', icon: Sun, time: mealTimeRanges.lunch },
  { id: 'evening', label: 'Evening', icon: Moon, time: mealTimeRanges.evening },
];

const MealTabs = ({ activeTab, onTabChange, activeMealType }: MealTabsProps) => {
  return (
    <div className="flex flex-col sm:flex-row gap-3 p-2 bg-muted/50 rounded-2xl">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const isCurrentMeal = activeMealType === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-xl transition-all duration-300",
              isActive
                ? "bg-card shadow-elevated"
                : "hover:bg-card/50"
            )}
          >
            <div className={cn(
              "flex items-center justify-center w-10 h-10 rounded-full transition-colors",
              isActive
                ? "bg-gradient-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span className={cn(
                  "font-semibold",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}>
                  {tab.label}
                </span>
                {isCurrentMeal && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-success-light text-success animate-pulse-soft">
                    Now
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground">{tab.time}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default MealTabs;
