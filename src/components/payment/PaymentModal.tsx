import { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Check, 
  Smartphone,
  Loader2,
} from 'lucide-react';
import { PaymentMethod } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalAmount: number;
  onPaymentSuccess: (phoneNumber: string) => Promise<void>;
}

const paymentMethods: { id: PaymentMethod; name: string; icon: typeof Smartphone; color: string }[] = [
  { id: 'bkash', name: 'bKash', icon: Smartphone, color: 'bg-pink-500' },
];

const PaymentModal = ({ isOpen, onClose, totalAmount, onPaymentSuccess }: PaymentModalProps) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async () => {
    if (!selectedMethod || !phoneNumber.trim()) return;
    
    setIsProcessing(true);

    try {
      await onPaymentSuccess(phoneNumber.trim());
      setSelectedMethod(null);
      setPhoneNumber('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to process payment');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Payment</DialogTitle>
          <DialogDescription>
            Select your preferred payment method
          </DialogDescription>
        </DialogHeader>

        {/* Amount Display */}
        <div className="flex items-center justify-between p-4 bg-muted rounded-xl">
          <span className="text-muted-foreground">Total Amount</span>
          <span className="text-2xl font-bold text-gradient">৳{totalAmount}</span>
        </div>

        {/* Payment Methods */}
        <div className="space-y-3">
          {paymentMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => setSelectedMethod(method.id)}
              className={cn(
                "w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200",
                selectedMethod === method.id
                  ? "border-primary bg-coral-light"
                  : "border-border hover:border-primary/50"
              )}
            >
              <div className={cn(
                "flex items-center justify-center w-12 h-12 rounded-xl text-primary-foreground",
                method.color
              )}>
                <method.icon className="w-6 h-6" />
              </div>
              <span className="font-medium text-foreground">{method.name}</span>
              {selectedMethod === method.id && (
                <Check className="ml-auto w-5 h-5 text-primary" />
              )}
            </button>
          ))}
        </div>

        {/* Phone Number Input for bKash */}
        {selectedMethod === 'bkash' && (
          <div className="space-y-2 animate-fade-in">
            <label className="text-sm font-medium text-foreground">
              bKash Number
            </label>
            <Input
              type="tel"
              placeholder="01XXXXXXXXX"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="h-12"
            />
          </div>
        )}

        {/* Pay Button */}
        <Button
          variant="coral"
          size="lg"
          className="w-full mt-2"
          disabled={!selectedMethod || isProcessing || !phoneNumber}
          onClick={handlePayment}
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing bKash Payment...
            </>
          ) : (
            `Pay ৳${totalAmount} via bKash`
          )}
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          You will be redirected to bKash checkout to complete payment
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentModal;
