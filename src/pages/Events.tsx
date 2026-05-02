import { useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import PaymentModal from '@/components/payment/PaymentModal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Users, 
  PartyPopper,
  Plus,
  Minus,
  CheckCircle,
  CreditCard,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { venueMapping } from '@/data/mockData';
import { University } from '@/types';
import { eventOrderApi, paymentApi } from '@/lib/api';
import { getLocalUser } from '@/lib/auth';

const eventMenuItems = [
  { id: 'biryani', name: 'Chicken Biryani', price: 100 },
  { id: 'tehari', name: 'Beef Tehari', price: 90 },
  { id: 'polao', name: 'Mutton Polao', price: 150 },
  { id: 'khichuri', name: 'Khichuri with Egg', price: 60 },
  { id: 'snacks', name: 'Snacks Platter', price: 50 },
];

const Events = () => {
  type SubmittedEventOrder = { id: string; totalAmount: number };

  const currentUser = getLocalUser();
  const [eventName, setEventName] = useState('');
  const [date, setDate] = useState<Date>();
  const [university, setUniversity] = useState<University>((currentUser?.university as University) || 'BUET');
  const [guestCount, setGuestCount] = useState(50);
  const [selectedItems, setSelectedItems] = useState<{ id: string; quantity: number }[]>([]);
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedEventOrder | null>(null);
  const [showPaymentChoice, setShowPaymentChoice] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const selectedVenue = venueMapping[university] || venueMapping.BUET;

  const handleItemQuantityChange = (itemId: string, change: number) => {
    setSelectedItems((prev) => {
      const existing = prev.find((item) => item.id === itemId);
      if (existing) {
        const newQuantity = existing.quantity + change;
        if (newQuantity <= 0) {
          return prev.filter((item) => item.id !== itemId);
        }
        return prev.map((item) =>
          item.id === itemId ? { ...item, quantity: newQuantity } : item
        );
      }
      if (change > 0) {
        return [...prev, { id: itemId, quantity: change }];
      }
      return prev;
    });
  };

  const getItemQuantity = (itemId: string) => {
    return selectedItems.find((item) => item.id === itemId)?.quantity || 0;
  };

  const totalAmount = selectedItems.reduce((sum, selectedItem) => {
    const item = eventMenuItems.find((i) => i.id === selectedItem.id);
    return sum + (item?.price || 0) * selectedItem.quantity;
  }, 0);
  const isFacultyUser = currentUser?.role === 'faculty';
  const facultyEventDiscount = isFacultyUser ? Math.round(totalAmount * 0.15) : 0;
  const finalPayableAmount = totalAmount - facultyEventDiscount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName || !date || selectedItems.length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    const totalAmount = selectedItems.reduce((sum, selectedItem) => {
      const item = eventMenuItems.find((i) => i.id === selectedItem.id);
      return sum + (item?.price || 0) * selectedItem.quantity;
    }, 0);

    try {
      const response = await eventOrderApi.create({
        eventName,
        eventDate: date.toISOString(),
        venue: selectedVenue.venue,
        totalQuantity: guestCount,
        totalAmount,
        notes,
        university,
        items: selectedItems.map((selectedItem) => {
          const menuItem = eventMenuItems.find((item) => item.id === selectedItem.id);
          return {
            itemId: selectedItem.id,
            name: menuItem?.name || selectedItem.id,
            quantity: selectedItem.quantity,
            price: menuItem?.price || 0,
          };
        }),
      });

      setSubmittedOrder({
        id: response.eventOrder.id,
        totalAmount: response.eventOrder.totalAmount,
      });
      setIsSubmitted(true);
      toast.success('Event order submitted successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Unable to submit event order.');
    }
  };

  const handleProceedToPayment = () => {
    setIsPaymentModalOpen(true);
  };

  const handleEventPaymentSuccess = async (phoneNumber: string) => {
    if (!submittedOrder?.id) {
      throw new Error('Order not found for payment.');
    }

    const response = await paymentApi.createSslCommerzPayment({
      orderType: 'event',
      orderId: submittedOrder.id,
      payerReference: phoneNumber,
    });

    const checkoutUrl = response.bkashURL || response.gatewayPageURL || response.GatewayPageURL;
    if (!checkoutUrl) {
      throw new Error('Unable to open SSLCommerz checkout URL.');
    }

    setIsPaymentModalOpen(false);
    window.location.href = checkoutUrl;
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header isLoggedIn={true} userName={currentUser?.name || 'Student'} />
        
        <main className="flex-1 container mx-auto px-4 py-16">
          <div className="max-w-lg mx-auto text-center">
            <div className="flex items-center justify-center w-20 h-20 mx-auto rounded-full bg-success-light mb-6 animate-scale-in">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Event Order Submitted!
            </h2>
            <p className="text-muted-foreground mb-8">
              Your event order has been received. Our team will contact you within 24 hours to confirm the details.
            </p>
            <div className="bg-card rounded-2xl border border-border/50 p-6 text-left mb-8">
              <h3 className="font-semibold mb-4">Order Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Event</span>
                  <span className="font-medium">{eventName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{date && format(date, 'PPP')}</span>
                </div>
              <div className="flex justify-between">
                  <span className="text-muted-foreground">Venue</span>
                  <span className="font-medium">{selectedVenue.venue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Food Supplier</span>
                  <span className="font-medium">{selectedVenue.supplier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Guests</span>
                  <span className="font-medium">{guestCount} people</span>
                </div>
                <div className="pt-3 border-t border-border flex justify-between">
                  <span className="font-medium">Total Amount</span>
                  <span className="font-bold text-gradient">৳{submittedOrder?.totalAmount ?? totalAmount}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                variant="coral"
                onClick={() => {
                  setIsSubmitted(false);
                  setSubmittedOrder(null);
                  setShowPaymentChoice(false);
                }}
              >
                Place Another Order
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPaymentChoice((prev) => !prev)}
              >
                Pay Now or Later
              </Button>
            </div>

            {showPaymentChoice && (
              <div className="mt-6 bg-card rounded-2xl border border-border/50 p-5 text-left">
                <p className="text-sm text-muted-foreground mb-4">
                  You can pay now to confirm faster, or pay later from My Orders.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    className="flex-1"
                    onClick={handleProceedToPayment}
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    Proceed to Payment
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowPaymentChoice(false);
                      toast.success('You can complete payment later from My Orders.');
                    }}
                  >
                    Pay Later
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>

        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          totalAmount={submittedOrder?.totalAmount || totalAmount}
          onPaymentSuccess={handleEventPaymentSuccess}
        />

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Student'} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-primary text-primary-foreground">
                <PartyPopper className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Event Food Orders</h1>
                <p className="text-muted-foreground">Order food in bulk for your events</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Event Details */}
            <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-6">
              <h2 className="text-lg font-semibold text-foreground">Event Details</h2>
              
              <div className="space-y-2">
                <Label htmlFor="eventName">Event Name</Label>
                <Input
                  id="eventName"
                  placeholder="e.g., Department Reunion 2024"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="h-12"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Event Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full h-12 justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                        disabled={(date) => date < new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Number of Guests</Label>
                  <Select 
                    value={guestCount.toString()} 
                    onValueChange={(v) => setGuestCount(parseInt(v))}
                  >
                    <SelectTrigger className="h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[25, 50, 75, 100, 150, 200, 250, 300].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            {num} people
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="university">University</Label>
                <Select value={university} onValueChange={(val) => setUniversity(val as University)}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BUET">BUET</SelectItem>
                    <SelectItem value="CUET">CUET</SelectItem>
                    <SelectItem value="KUET">KUET</SelectItem>
                    <SelectItem value="RUET">RUET</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3 p-4 bg-muted rounded-xl">
                <MapPin className="w-5 h-5 text-secondary" />
                <div>
                  <p className="font-medium">Venue: {selectedVenue.venue}</p>
                  <p className="text-sm text-muted-foreground">Food supplied by {selectedVenue.supplier}</p>
                </div>
              </div>
            </div>

            {/* Menu Selection */}
            <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-6">
              <h2 className="text-lg font-semibold text-foreground">Select Menu Items</h2>
              
              <div className="space-y-3">
                {eventMenuItems.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border-2 transition-colors",
                      getItemQuantity(item.id) > 0
                        ? "border-primary bg-coral-light"
                        : "border-border"
                    )}
                  >
                    <div>
                      <p className="font-medium text-foreground">{item.name}</p>
                      <p className="text-sm text-primary font-semibold">৳{item.price} per person</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleItemQuantityChange(item.id, -guestCount)}
                        disabled={getItemQuantity(item.id) === 0}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-16 text-center font-medium">
                        {getItemQuantity(item.id)} servings
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleItemQuantityChange(item.id, guestCount)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Notes */}
            <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Additional Notes</h2>
              <Textarea
                placeholder="Any special requirements or dietary restrictions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>

            {/* Order Summary */}
            {selectedItems.length > 0 && (
              <div className="bg-card rounded-2xl border border-border/50 p-6 space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Order Summary</h2>
                <div className="space-y-2">
                  {selectedItems.map((selected) => {
                    const item = eventMenuItems.find((i) => i.id === selected.id);
                    if (!item) return null;
                    return (
                      <div key={selected.id} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          {item.name} x {selected.quantity}
                        </span>
                        <span className="font-medium">৳{item.price * selected.quantity}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-4 border-t border-border flex justify-between items-center">
                  <span className="text-lg font-medium">Subtotal</span>
                  <span className="text-2xl font-bold text-gradient">৳{totalAmount}</span>
                </div>
                {isFacultyUser && (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Faculty Event Discount (15%)</span>
                      <span className="font-medium text-green-600">-৳{facultyEventDiscount}</span>
                    </div>
                    <div className="border-t border-border pt-3 flex justify-between items-center">
                      <span className="text-lg font-medium">Estimated Payable</span>
                      <span className="text-2xl font-bold text-gradient">৳{finalPayableAmount}</span>
                    </div>
                  </>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="coral"
              size="lg"
              className="w-full"
              disabled={selectedItems.length === 0}
            >
              Submit Event Order
            </Button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Events;
