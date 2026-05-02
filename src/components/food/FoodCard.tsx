import { Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FoodItem } from '@/types';
import { cn } from '@/lib/utils';

interface FoodCardProps {
  food: FoodItem;
  onReserve: (food: FoodItem) => void;
  isInCart?: boolean;
}

const FoodCard = ({ food, onReserve, isInCart = false }: FoodCardProps) => {
  const getStatusBadge = () => {
    switch (food.availability) {
      case 'enough':
        return (
          <Badge className="bg-success-light text-success border-0">
            <Check className="w-3 h-3 mr-1" />
            Available
          </Badge>
        );
      case 'limited':
        return (
          <Badge className="bg-warning-light text-warning border-0">
            Limited
          </Badge>
        );
      case 'sold-out':
        return (
          <Badge className="bg-danger-light text-danger border-0">
            Sold Out
          </Badge>
        );
    }
  };

  const isSoldOut = food.availability === 'sold-out';

  return (
    <div className={cn(
      "group h-full bg-white rounded-xl border border-gray-200 p-6 card-hover flex flex-col",
      isSoldOut && "opacity-75"
    )}>
      {/* Content */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-navy text-xl mb-2 text-left">
            {food.name}
          </h3>
          <p
            className="text-gray-600 leading-relaxed min-h-[72px] text-left"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {food.description}
          </p>
        </div>
        
        {/* Price */}
        <div className="text-right shrink-0">
          <span className="text-2xl font-bold text-navy">৳{food.price}</span>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {getStatusBadge()}
        </div>
      </div>

      {/* Reserve Button */}
      <Button
        className="w-full bg-navy text-white hover:bg-navy/90 mt-auto"
        disabled={isSoldOut}
        onClick={() => onReserve(food)}
      >
        {isSoldOut ? (
          'Sold Out'
        ) : isInCart ? (
          <>
            <Check className="w-4 h-4 mr-2" />
            Added to Cart
          </>
        ) : (
          <>
            <Plus className="w-4 h-4 mr-2" />
            Reserve Food
          </>
        )}
      </Button>
    </div>
  );
};

export default FoodCard;
