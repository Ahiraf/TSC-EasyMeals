import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Trash2, Plus, Minus, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
  isCheckingOut?: boolean;
  maxItemsPerOrder?: number;
}

const CartSidebar = ({
  isOpen,
  onClose,
  onCheckout,
  isCheckingOut = false,
  maxItemsPerOrder = 5,
}: CartSidebarProps) => {
  const { cart, removeFromCart, updateQuantity, totalItems, discountedTotalAmount } = useCart();

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:w-96 flex flex-col">
        <SheetHeader>
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            <SheetTitle>Your Cart</SheetTitle>
          </div>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <ShoppingCart className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-muted-foreground">Your cart is empty</p>
            </div>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border/50"
                >
                  <img
                    src={item.image || '/hero-food.jpg'}
                    alt={item.name}
                    className="w-14 h-14 rounded-md object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground truncate text-sm">
                      {item.name}
                    </h4>
                    <p className="text-xs text-primary font-semibold">৳{item.price}</p>
                    <p className="text-xs text-muted-foreground">
                      Subtotal: ৳{item.price * item.quantity}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-danger hover:bg-danger-light"
                      onClick={() => removeFromCart(item.id)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                    <div className="flex items-center gap-1 border border-border rounded-md">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-5 text-center text-xs font-medium">
                        {item.quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary & Info */}
            <div className="space-y-4 border-t border-border pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Items in cart:</span>
                <span className="font-semibold">{totalItems}</span>
              </div>
              <div
                className={cn(
                  'p-3 rounded-lg text-xs',
                  totalItems >= maxItemsPerOrder
                    ? 'bg-danger-light text-danger'
                    : 'bg-secondary-light text-secondary'
                )}
              >
                {totalItems >= maxItemsPerOrder
                  ? `Maximum ${maxItemsPerOrder} items per order reached`
                  : `${maxItemsPerOrder - totalItems} item${maxItemsPerOrder - totalItems !== 1 ? 's' : ''} remaining`}
              </div>

              {/* Total & Checkout */}
              <div className="flex items-center justify-between py-3 border-t border-border">
                <span className="text-lg font-medium">Total</span>
                <span className="text-2xl font-bold text-gradient">৳{discountedTotalAmount}</span>
              </div>
              <Button
                variant="coral"
                size="lg"
                className="w-full"
                onClick={onCheckout}
                disabled={isCheckingOut || cart.length === 0}
              >
                {isCheckingOut ? 'Processing...' : 'Checkout'}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartSidebar;
