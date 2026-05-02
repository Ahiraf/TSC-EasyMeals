import { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  MapPin, 
  Clock, 
  AlertCircle, 
  CreditCard,
  Loader2,
  Trash2,
  Plus,
  Minus
} from 'lucide-react';
import { FoodItem } from '@/types';
import { cn } from '@/lib/utils';
import { getLocalUser } from '@/lib/auth';

interface CartItem extends FoodItem {
  quantity: number;
}

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToPayment: () => Promise<void> | void;
  isProceedingToPayment?: boolean;
}

const RESERVATION_VALIDITY_MINUTES = 60;
const MAX_ITEMS_PER_ORDER = 5;
const FACULTY_DISCOUNT_PERCENTAGE = 5;
const FACULTY_UNIQUE_ITEMS_MINIMUM = 5;

const ReservationModal = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToPayment,
  isProceedingToPayment = false,
}: ReservationModalProps) => {
  const [countdown, setCountdown] = useState(RESERVATION_VALIDITY_MINUTES * 60);
  const currentUser = getLocalUser();

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setCountdown(RESERVATION_VALIDITY_MINUTES * 60);
    }
  }, [isOpen]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const subtotalAmount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const uniqueItemCount = cartItems.length;
  const isFacultyEligibleForDiscount = currentUser?.role === 'faculty' && uniqueItemCount >= FACULTY_UNIQUE_ITEMS_MINIMUM;
  const discountAmount = isFacultyEligibleForDiscount ? Math.round(subtotalAmount * (FACULTY_DISCOUNT_PERCENTAGE / 100)) : 0;
  const totalAmount = subtotalAmount - discountAmount;

  const pickupTime = new Date();
  pickupTime.setMinutes(pickupTime.getMinutes() + 30);
  const pickupTimeStr = pickupTime.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });

  const isExpiring = countdown < 120;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[96vw] max-w-2xl max-h-[96vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Your Reservation</DialogTitle>
          <DialogDescription>
            Review your items and proceed to payment
          </DialogDescription>
        </DialogHeader>

        {/* Countdown Timer */}
        <div className={cn(
          "flex items-center justify-between p-4 rounded-xl border",
          isExpiring ? "bg-primary/10 border-primary/25" : "bg-secondary/60 border-border"
        )}>
          <div className="flex items-center gap-2">
            <Clock className={cn(
              "w-5 h-5",
              isExpiring ? "text-primary" : "text-navy"
            )} />
            <span className={cn(
              "text-sm font-medium",
              isExpiring ? "text-primary" : "text-navy"
            )}>
              Reservation expires in
            </span>
          </div>
          <span className={cn(
            "text-2xl font-bold font-mono",
            isExpiring ? "text-primary animate-pulse" : "text-navy"
          )}>
            {formatTime(countdown)}
          </span>
        </div>

        {/* Warning Notices */}
        <div className="space-y-2">
          <div className="flex items-start gap-3 p-4 bg-muted rounded-xl">
            <AlertCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Important:</span> Your selected menu items will stay in pending state for 1 hour. Complete payment within 1 hour or the order will be auto-cancelled.
            </p>
          </div>
          <div className="flex items-center justify-between px-4 py-2 bg-secondary/10 rounded-lg text-sm">
            <span className="text-muted-foreground">Max items per order:</span>
            <span className="font-semibold text-secondary">{MAX_ITEMS_PER_ORDER} items</span>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 min-h-[150px] max-h-[34vh] sm:max-h-[38vh] overflow-y-auto space-y-3 pr-1">
          {cartItems.length === 0 ? (
            <div className="h-full min-h-36 flex items-center justify-center rounded-xl border border-dashed border-border">
              <p className="text-sm text-muted-foreground">Select items to your cart</p>
            </div>
          ) : (
            cartItems.map((item) => (
              <div key={item.id} className="flex items-start gap-3 p-4 bg-card rounded-xl border border-border/70">
                <img
                  src={item.image || '/hero-food.jpg'}
                  alt=""
                  className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                  onError={(event) => {
                    const target = event.currentTarget;
                    if (!target.src.endsWith('/hero-food.jpg')) {
                      target.src = '/hero-food.jpg';
                      return;
                    }
                    target.style.display = 'none';
                  }}
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <h4 className="font-semibold text-foreground leading-snug">{item.name}</h4>
                  <p className="text-xs text-muted-foreground">Unit Price: ৳{item.price}</p>
                  <p className="text-sm font-semibold text-primary">Item Total: ৳{item.price * item.quantity}</p>
                </div>
                <div className="w-[110px] flex flex-col items-end gap-2 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-danger hover:bg-danger-light"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-1 border border-border rounded-md bg-muted/30">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="w-7 text-center font-semibold">{item.quantity}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pickup Info */}
        <div className="space-y-2 pt-3 border-t border-border shrink-0">
          <div className="flex items-center gap-3 text-sm">
            <MapPin className="w-5 h-5 text-secondary" />
            <div>
              <span className="text-muted-foreground">Pickup Location: </span>
              <span className="font-medium">TSC Cafeteria</span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Clock className="w-5 h-5 text-secondary" />
            <div>
              <span className="text-muted-foreground">Pickup Time: </span>
              <span className="font-medium">{pickupTimeStr} - {
                new Date(pickupTime.getTime() + 30 * 60000).toLocaleTimeString('en-US', { 
                  hour: 'numeric', 
                  minute: '2-digit',
                  hour12: true 
                })
              }</span>
            </div>
          </div>
        </div>

        {/* Total & Payment */}
        <DialogFooter className="flex-col gap-3 sm:flex-col shrink-0">
          <div className="space-y-2 w-full border-t border-border pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">৳{subtotalAmount}</span>
            </div>
            {isFacultyEligibleForDiscount && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-primary font-medium">Faculty Discount (5%)</span>
                <span className="text-primary font-medium">-৳{discountAmount}</span>
              </div>
            )}
            <div className="flex items-center justify-between py-2 border-t border-border">
              <span className="text-lg font-medium">Total Amount</span>
              <span className="text-2xl font-bold text-gradient">৳{totalAmount}</span>
            </div>
          </div>
          <Button 
            variant="coral" 
            size="lg" 
            className="w-full"
            onClick={onProceedToPayment}
            disabled={isProceedingToPayment || cartItems.length === 0}
          >
            {isProceedingToPayment ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Reserving Items...
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                Proceed to Payment
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReservationModal;
