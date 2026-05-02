import { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FoodCard from '@/components/food/FoodCard';
import MealTabs from '@/components/food/MealTabs';
import ReservationModal from '@/components/reservation/ReservationModal';
import PaymentModal from '@/components/payment/PaymentModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Filter, X } from 'lucide-react';
import { getActiveMealType } from '@/data/mockData';
import { FoodItem, MealType } from '@/types';
import { toast } from 'sonner';
import { ApiFoodItem, foodApi, orderApi, paymentApi } from '@/lib/api';
import { getLocalUser } from '@/lib/auth';
import { useCart } from '@/contexts/CartContext';

const MAX_ITEMS_PER_ORDER = 5;
const MAX_ORDERS_PER_STUDENT = 2;

const resolveFoodId = (item: ApiFoodItem): string => {
  const fallbackId = (item as ApiFoodItem & { _id?: string })._id;
  return item.id || fallbackId || '';
};

const Menu = () => {
  const [activeMealType] = useState<MealType>(getActiveMealType());
  const [selectedTab, setSelectedTab] = useState<MealType>(activeMealType);
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'enough' | 'limited' | 'sold-out'>('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [isLoadingFoods, setIsLoadingFoods] = useState(false);
  const [isReservationOpen, setIsReservationOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isCreatingPendingOrder, setIsCreatingPendingOrder] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [pendingOrderTotal, setPendingOrderTotal] = useState(0);
  const currentUser = getLocalUser();
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, discountedTotalAmount } = useCart();

  useEffect(() => {
    const timeout = setTimeout(async () => {
      setIsLoadingFoods(true);
      try {
        const response = await foodApi.list({
          mealType: selectedTab,
          search: searchQuery || undefined,
        });

        setFoods(
          response.items.map((item) => ({
            id: resolveFoodId(item),
            name: item.name,
            description: item.description,
            price: item.price,
            image: item.imageUrl || '/hero-food.jpg',
            mealType: item.mealType,
            availability: item.availability,
          }))
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load menu');
      } finally {
        setIsLoadingFoods(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [selectedTab, searchQuery]);

  // Apply availability filter
  const filteredFoods = foods.filter((food) => {
    if (availabilityFilter === 'all') return true;
    return food.availability === availabilityFilter;
  });

  const totalItemsInCart = totalItems;

  const handleReserve = (food: FoodItem) => {
    const existingItem = cart.find((item) => item.id === food.id);
    
    if (existingItem) {
      toast.info('Item already in cart');
      return;
    }

    if (totalItemsInCart >= MAX_ITEMS_PER_ORDER) {
      toast.error(`Maximum ${MAX_ITEMS_PER_ORDER} items per order allowed`);
      return;
    }

    addToCart(food);
    toast.success(`${food.name} added to cart`);
  };

  const handleUpdateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) return;
    
    const otherItemsTotal = cart.reduce((sum, item) => 
      item.id !== id ? sum + item.quantity : sum, 0);
    
    if (otherItemsTotal + quantity > MAX_ITEMS_PER_ORDER) {
      toast.error(`Maximum ${MAX_ITEMS_PER_ORDER} items per order allowed`);
      return;
    }
    
    updateQuantity(id, quantity);
  };

  const handleRemoveItem = (id: string) => {
    removeFromCart(id);
    toast.info('Item removed from cart');
  };

  const handleProceedToPayment = async () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setIsCreatingPendingOrder(true);
    try {
      const response = await orderApi.create({
        items: cart.map((item) => ({ foodId: item.id, quantity: item.quantity })),
        pickupLocation: 'TSC Cafeteria',
        pickupTime: new Date().toISOString(),
        paymentMethod: 'bkash',
        paymentStatus: 'pending',
      });

      setPendingOrderId(response.order.id);
      setPendingOrderTotal(response.order.totalAmount);
      clearCart();
      setIsReservationOpen(false);
      setIsPaymentOpen(true);
      toast.success('Order added to MyOrders as pending for 1 hour.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create pending order');
    } finally {
      setIsCreatingPendingOrder(false);
    }
  };

  const handlePaymentSuccess = async (phoneNumber: string) => {
    if (!pendingOrderId) {
      throw new Error('No pending order found for payment.');
    }

    const response = await paymentApi.createSslCommerzPayment({
      orderType: 'regular',
      orderId: pendingOrderId,
      payerReference: phoneNumber,
    });

    const checkoutUrl = response.bkashURL || response.gatewayPageURL || response.GatewayPageURL;
    if (!checkoutUrl) throw new Error('Unable to open SSLCommerz checkout URL.');

    setIsPaymentOpen(false);
    window.location.href = checkoutUrl;
  };

  const paymentAmount = pendingOrderTotal || discountedTotalAmount;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header
        isLoggedIn={true}
        userName={currentUser?.name || 'Student'}
        onOpenCart={() => setIsReservationOpen(true)}
        cartItemCount={totalItemsInCart}
        cartTotalAmount={discountedTotalAmount}
      />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-2">
            Today's Menu
          </h1>
          <p className="text-muted-foreground">
            Fresh and delicious food from TSC Cafeteria
          </p>
        </div>

        {/* Meal Tabs */}
        <div className="mb-8">
          <MealTabs
            activeTab={selectedTab}
            onTabChange={setSelectedTab}
            activeMealType={activeMealType}
          />
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search for food..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
          <div className="relative">
            <Button 
              variant="outline" 
              className="h-12 w-full sm:w-auto"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
            >
              <Filter className="w-5 h-5 mr-2" />
              Filters
            </Button>
            
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg p-4 z-50">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-sm">Availability</h3>
                  <button onClick={() => setIsFilterOpen(false)} className="text-gray-500 hover:text-gray-700">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {[
                    { value: 'all', label: 'All Items' },
                    { value: 'enough', label: '✅ In Stock' },
                    { value: 'limited', label: '⚠️ Limited Stock' },
                    { value: 'sold-out', label: '❌ Sold Out' },
                  ].map((option) => (
                    <label key={option.value} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                      <input
                        type="radio"
                        name="availability"
                        value={option.value}
                        checked={availabilityFilter === option.value}
                        onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'enough' | 'limited' | 'sold-out')}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Food Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 auto-rows-fr">
          {filteredFoods.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              onReserve={handleReserve}
              isInCart={cart.some((item) => item.id === food.id)}
            />
          ))}
        </div>

        {!isLoadingFoods && filteredFoods.length === 0 && (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-lg">
              {foods.length === 0 ? 'No food items found for this meal time' : 'No items match your filters'}
            </p>
          </div>
        )}

        {isLoadingFoods && (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-lg">Loading menu items...</p>
          </div>
        )}
      </main>

      {/* Modals */}
      <ReservationModal
        isOpen={isReservationOpen}
        onClose={() => setIsReservationOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToPayment={handleProceedToPayment}
        isProceedingToPayment={isCreatingPendingOrder}
      />

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        totalAmount={paymentAmount}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <Footer />
    </div>
  );
};

export default Menu;
