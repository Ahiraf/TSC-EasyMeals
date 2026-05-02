import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Plus,
  Building2,
  MapPin,
  Users,
  Calendar,
  Clock,
  Utensils,
  CheckCircle,
  ShoppingCart,
  ArrowRight,
} from 'lucide-react';
import { bulkOrderApi } from '@/lib/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface BulkOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

const MEETING_MENU = [
  {
    category: 'Mains',
    icon: '🍖',
    items: [
      { id: '1', name: 'Grilled Chicken Biryani', price: 280, category: 'Biryani' },
      { id: '2', name: 'Mutton Biryani', price: 320, category: 'Biryani' },
      { id: '3', name: 'Fish Curry with Rice', price: 250, category: 'Curry' },
      { id: '4', name: 'Beef Kacchi', price: 350, category: 'Kacchi' },
      { id: '5', name: 'Vegetable Biryani', price: 180, category: 'Vegetarian' },
    ],
  },
  {
    category: 'Sides & Salads',
    icon: '🥗',
    items: [
      { id: '6', name: 'Mixed Green Salad', price: 80, category: 'Salad' },
      { id: '7', name: 'Raita', price: 50, category: 'Side' },
      { id: '8', name: 'Pickle & Papad', price: 40, category: 'Side' },
      { id: '9', name: 'Grilled Vegetables', price: 100, category: 'Side' },
    ],
  },
  {
    category: 'Breads',
    icon: '🥖',
    items: [
      { id: '10', name: 'Naan (per piece)', price: 30, category: 'Bread' },
      { id: '11', name: 'Roti (per piece)', price: 20, category: 'Bread' },
      { id: '12', name: 'Paratha (per piece)', price: 35, category: 'Bread' },
    ],
  },
  {
    category: 'Desserts',
    icon: '🍰',
    items: [
      { id: '13', name: 'Kheer', price: 60, category: 'Dessert' },
      { id: '14', name: 'Gulab Jamun', price: 50, category: 'Dessert' },
      { id: '15', name: 'Jalebi', price: 40, category: 'Dessert' },
    ],
  },
  {
    category: 'Beverages',
    icon: '🥤',
    items: [
      { id: '16', name: 'Fresh Lemonade', price: 50, category: 'Beverage' },
      { id: '17', name: 'Iced Tea', price: 40, category: 'Beverage' },
      { id: '18', name: 'Mango Juice', price: 60, category: 'Beverage' },
    ],
  },
];

const FacultyBulkOrder = () => {
  const navigate = useNavigate();
  const currentUser = getLocalUser();
  const [selectedLocation, setSelectedLocation] = useState<'department' | 'tsc' | null>(null);
  const [cartItems, setCartItems] = useState<BulkOrderItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    meetingTitle: '',
    date: '',
    time: '',
    endTime: '',
    attendees: '',
    notes: '',
    location: '',
    quietZoneBooking: false,
  });

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const uniqueItemCount = cartItems.length;
  const discountPercentage = uniqueItemCount >= 5 ? 10 : 0;
  const discountedTotal = Math.round(cartTotal * (1 - discountPercentage / 100));
  const quietZoneCost = formData.quietZoneBooking && selectedLocation === 'tsc' ? 500 : 0;
  const finalTotal = discountedTotal + quietZoneCost;
  const savings = cartTotal - discountedTotal;

  const handleAddToCart = (item: { id: string; name: string; price: number; category: string }) => {
    const existingItem = cartItems.find(ci => ci.id === item.id);
    if (existingItem) {
      setCartItems(cartItems.map(ci =>
        ci.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
      ));
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
    toast.success(`${item.name} added to cart`);
  };

  const handleRemoveFromCart = (itemId: string) => {
    setCartItems(cartItems.filter(item => item.id !== itemId));
  };

  const handleIncreaseQuantity = (itemId: string) => {
    setCartItems(cartItems.map(item =>
      item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item
    ));
  };

  const handleDecreaseQuantity = (itemId: string) => {
    setCartItems(cartItems.map(item =>
      item.id === itemId && item.quantity > 1
        ? { ...item, quantity: item.quantity - 1 }
        : item
    ).filter(item => item.quantity > 0));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (cartItems.length === 0) {
      toast.error('Please add items to your order');
      setIsSubmitting(false);
      return;
    }

    if (!selectedLocation || !formData.meetingTitle || !formData.date || !formData.time) {
      toast.error('Please fill in all required fields');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await bulkOrderApi.create({
        meetingTitle: formData.meetingTitle,
        meetingDate: formData.date,
        meetingTime: formData.time,
        location: selectedLocation,
        attendees: formData.attendees ? parseInt(formData.attendees) : 0,
        items: cartItems.map(item => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
        })),
        totalAmount: finalTotal,
        mealSubtotal: discountedTotal,
        quietZoneBooking: formData.quietZoneBooking,
        quietZoneCost: quietZoneCost,
        notes: formData.notes,
        university: currentUser?.university,
      });

      toast.success('Bulk order placed successfully!');
      setIsOpen(false);
      setCartItems([]);
      setFormData({
        meetingTitle: '',
        date: '',
        time: '',
        endTime: '',
        attendees: '',
        notes: '',
        location: '',
        quietZoneBooking: false,
      });
      setSelectedLocation(null);

      // Redirect to orders page to show the new order
      setTimeout(() => {
        navigate('/orders');
      }, 1000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to place order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-navy mb-2">Bulk Meal Ordering</h1>
            <p className="text-gray-600 text-lg">Order meals for departmental meetings and events</p>
          </div>

          {/* Location Selection */}
          {!selectedLocation ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
              {/* Department Meeting */}
              <Card
                className="cursor-pointer hover:shadow-lg transition-all border-2 hover:border-navy/30"
                onClick={() => setSelectedLocation('department')}
              >
                <CardContent className="p-8">
                  <div className="flex items-center justify-center w-16 h-16 rounded-xl bg-blue-100 text-blue-600 mx-auto mb-6">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-center text-navy mb-3">
                    Department Meeting
                  </h3>
                  <p className="text-gray-600 text-center mb-6">
                    Order meals for meetings in your department office or conference room
                  </p>
                  <div className="space-y-3 text-sm text-gray-700 mb-6">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Delivered to your department</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Choose your preferred time</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Flexible for any group size</span>
                    </div>
                  </div>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    Select Location
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>

              {/* TSC Quiet Zone Meeting */}
              <Card
                className="cursor-pointer hover:shadow-lg transition-all border-2 hover:border-navy/30"
                onClick={() => setSelectedLocation('tsc')}
              >
                <CardContent className="p-8">
                  <div className="flex items-center justify-center w-16 h-16 rounded-xl bg-blue-100 text-blue-600 mx-auto mb-6">
                    <MapPin className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-center text-navy mb-3">
                    TSC Quiet Zone
                  </h3>
                  <p className="text-gray-600 text-center mb-6">
                    Book a private quiet area at TSC cafeteria for professional meetings
                  </p>
                  <div className="space-y-3 text-sm text-gray-700 mb-6">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Private quiet dining area</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Reserved seating for your group</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span>Meals served directly to table</span>
                    </div>
                  </div>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    Select Location
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <>
              {/* Back Button */}
              <Button
                variant="outline"
                className="mb-6"
                onClick={() => {
                  setSelectedLocation(null);
                  setCartItems([]);
                }}
              >
                ← Change Location
              </Button>

              {/* Location Badge */}
              <div className="mb-6 p-4 bg-navy/5 rounded-lg border border-navy/20">
                <p className="text-sm font-medium text-navy">
                  📍 Ordering for:{' '}
                  <span className="font-bold">
                    {selectedLocation === 'department'
                      ? 'Department Meeting'
                      : 'TSC Quiet Zone'}
                  </span>
                </p>
              </div>

              {/* Menu and Cart Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Menu Section */}
                <div className="lg:col-span-2">
                  <h2 className="text-2xl font-bold text-navy mb-6">Meeting Menu</h2>
                  <div className="space-y-6">
                    {MEETING_MENU.map((category, idx) => (
                      <Card key={idx} className="border-gray-200">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-navy">
                            <span className="text-2xl">{category.icon}</span>
                            {category.category}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {category.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                              >
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900">{item.name}</p>
                                  <p className="text-sm text-gray-600">৳{item.price}</p>
                                </div>
                                <Button
                                  size="sm"
                                  className="bg-navy hover:bg-navy/90 text-white"
                                  onClick={() => handleAddToCart(item)}
                                >
                                  <Plus className="w-4 h-4 mr-1" />
                                  Add
                                </Button>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Cart Section */}
                <div className="lg:col-span-1">
                  <Card className="sticky top-4 border-navy/20 bg-navy/5">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-navy">
                        <ShoppingCart className="w-5 h-5" />
                        Order Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {cartItems.length === 0 ? (
                        <p className="text-center text-gray-600 py-8">
                          Add items from menu to get started
                        </p>
                      ) : (
                        <>
                          {/* Cart Items */}
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {cartItems.map((item) => (
                              <div
                                key={item.id}
                                className="p-3 bg-white rounded-lg border border-navy/10"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex-1">
                                    <p className="font-medium text-gray-900 text-sm">
                                      {item.name}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                      ৳{item.price} x {item.quantity}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 text-red-600 hover:bg-red-50"
                                    onClick={() => handleRemoveFromCart(item.id)}
                                  >
                                    ×
                                  </Button>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      handleDecreaseQuantity(item.id)
                                    }
                                  >
                                    −
                                  </Button>
                                  <span className="text-sm font-medium min-w-8 text-center">
                                    {item.quantity}
                                  </span>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-6 w-6 p-0"
                                    onClick={() =>
                                      handleIncreaseQuantity(item.id)
                                    }
                                  >
                                    +
                                  </Button>
                                  <span className="text-sm font-medium ml-auto">
                                    ৳{item.price * item.quantity}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Pricing */}
                          <div className="border-t-2 border-navy/20 pt-4 space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Subtotal:</span>
                              <span className="font-medium">৳{cartTotal}</span>
                            </div>
                            {discountPercentage > 0 && (
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-600">
                                  Faculty Discount ({discountPercentage}%):
                                </span>
                                <span className="font-medium text-green-600">
                                  -৳{savings}
                                </span>
                              </div>
                            )}
                            {discountPercentage === 0 && (
                              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">
                                Add at least 5 unique food items to unlock a 10% faculty discount.
                              </div>
                            )}
                            {quietZoneCost > 0 && (
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-600">
                                  Quiet Zone Booking:
                                </span>
                                <span className="font-medium">৳{quietZoneCost}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-lg font-bold bg-white rounded p-3">
                              <span>Total:</span>
                              <span className="text-navy">
                                ৳{finalTotal}
                              </span>
                            </div>
                          </div>

                          {/* Order Button */}
                          <Dialog open={isOpen} onOpenChange={setIsOpen}>
                            <DialogTrigger asChild>
                              <Button className="w-full bg-navy hover:bg-navy/90 text-white">
                                <Utensils className="w-4 h-4 mr-2" />
                                Proceed to Payment
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Meeting Details</DialogTitle>
                              </DialogHeader>

                              <form
                                onSubmit={handleSubmitOrder}
                                className="space-y-4"
                              >
                                <div>
                                  <label className="text-sm font-medium">
                                    Meeting Title *
                                  </label>
                                  <input
                                    type="text"
                                    value={formData.meetingTitle}
                                    onChange={(e) =>
                                      setFormData({
                                        ...formData,
                                        meetingTitle: e.target.value,
                                      })
                                    }
                                    placeholder="e.g., Faculty Meeting - Physics Dept"
                                    className="w-full border rounded-lg p-2 mt-1"
                                    required
                                  />
                                </div>

                                <div>
                                  <label className="text-sm font-medium">
                                    Date *
                                  </label>
                                  <input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) =>
                                      setFormData({
                                        ...formData,
                                        date: e.target.value,
                                      })
                                    }
                                    className="w-full border rounded-lg p-2 mt-1"
                                    required
                                  />
                                </div>

                                <div>
                                  <label className="text-sm font-medium">
                                    Time *
                                  </label>
                                  <input
                                    type="time"
                                    value={formData.time}
                                    onChange={(e) =>
                                      setFormData({
                                        ...formData,
                                        time: e.target.value,
                                      })
                                    }
                                    className="w-full border rounded-lg p-2 mt-1"
                                    required
                                  />
                                </div>

                                <div>
                                  <label className="text-sm font-medium">
                                    Number of Attendees
                                  </label>
                                  <input
                                    type="number"
                                    value={formData.attendees}
                                    onChange={(e) =>
                                      setFormData({
                                        ...formData,
                                        attendees: e.target.value,
                                      })
                                    }
                                    placeholder="Expected attendees"
                                    className="w-full border rounded-lg p-2 mt-1"
                                    min="1"
                                  />
                                </div>

                                {selectedLocation === 'tsc' && (
                                  <label className="flex items-center gap-2 cursor-pointer p-3 bg-blue-50 rounded-lg border border-blue-200">
                                    <input
                                      type="checkbox"
                                      checked={
                                        formData.quietZoneBooking
                                      }
                                      onChange={(e) =>
                                        setFormData({
                                          ...formData,
                                          quietZoneBooking:
                                            e.target.checked,
                                        })
                                      }
                                    />
                                    <span className="text-sm font-medium">
                                      Reserve Quiet Zone (+৳500)
                                    </span>
                                  </label>
                                )}

                                {formData.quietZoneBooking && selectedLocation === 'tsc' && (
                                  <div>
                                    <label className="text-sm font-medium">
                                      End Time *
                                    </label>
                                    <input
                                      type="time"
                                      value={formData.endTime}
                                      onChange={(e) =>
                                        setFormData({
                                          ...formData,
                                          endTime: e.target.value,
                                        })
                                      }
                                      className="w-full border rounded-lg p-2 mt-1"
                                      required
                                    />
                                  </div>
                                )}

                                <div>
                                  <label className="text-sm font-medium">
                                    Special Notes
                                  </label>
                                  <textarea
                                    value={formData.notes}
                                    onChange={(e) =>
                                      setFormData({
                                        ...formData,
                                        notes: e.target.value,
                                      })
                                    }
                                    placeholder="Any special instructions..."
                                    className="w-full border rounded-lg p-2 mt-1 resize-none"
                                    rows={3}
                                  />
                                </div>

                                <div className="pt-4 border-t space-y-2 text-sm">
                                  <div className="flex justify-between font-medium">
                                    <span>Meal Total:</span>
                                    <span>৳{discountedTotal}</span>
                                  </div>
                                  {formData.quietZoneBooking && (
                                    <div className="flex justify-between text-gray-600">
                                      <span>Quiet Zone:</span>
                                      <span>৳500</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between text-lg font-bold bg-navy/5 p-2 rounded">
                                    <span>Final Total:</span>
                                    <span>৳{finalTotal}</span>
                                  </div>
                                </div>

                                <Button
                                  type="submit"
                                  className="w-full bg-navy hover:bg-navy/90"
                                  disabled={isSubmitting}
                                >
                                  {isSubmitting ? 'Processing...' : 'Confirm Order'}
                                </Button>
                              </form>
                            </DialogContent>
                          </Dialog>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default FacultyBulkOrder;
