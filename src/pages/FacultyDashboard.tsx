import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import EditProfileModal from '@/components/profile/EditProfileModal';
import PaymentModal from '@/components/payment/PaymentModal';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  Package,
  TrendingUp,
  Calendar,
  ChevronRight,
  UtensilsCrossed,
  User,
  Users,
  Zap,
  Shield,
  Gift,
  Mail,
  MapPin,
  Building2,
  Edit2,
} from 'lucide-react';
import { ApiOrder, orderApi, ApiEventOrder, eventOrderApi, ApiBulkOrder, bulkOrderApi, paymentApi } from '@/lib/api';
import { toast } from 'sonner';
import DeleteOldAction from '@/components/common/DeleteOldAction';

const FacultyDashboard = () => {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [eventOrders, setEventOrders] = useState<ApiEventOrder[]>([]);
  const [bulkOrders, setBulkOrders] = useState<ApiBulkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [payingOrderType, setPayingOrderType] = useState<'regular' | 'event' | 'bulk' | null>(null);
  const [currentUser, setCurrentUser] = useState(getLocalUser());
  const [isDeletingOldRecords, setIsDeletingOldRecords] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);

  const loadOrders = useCallback(async (silent = false) => {
    try {
      const [orderResponse, eventOrderResponse, bulkOrderResponse] = await Promise.all([
        orderApi.listMine(),
        eventOrderApi.listMine(),
        bulkOrderApi.listMine(),
      ]);
      setOrders(orderResponse.orders);
      setEventOrders(eventOrderResponse.eventOrders);
      setBulkOrders(bulkOrderResponse.bulkOrders);
    } catch (error) {
      if (!silent) {
        toast.error(error instanceof Error ? error.message : 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const refreshOrders = () => {
      void loadOrders(true);
    };

    const interval = window.setInterval(refreshOrders, 10000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
      }
    };

    window.addEventListener('focus', refreshOrders);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshOrders);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [loadOrders]);

  const handleProfileUpdate = () => {
    setCurrentUser(getLocalUser());
  };

  const stats = useMemo(() => {
    const totalOrders = orders.length + eventOrders.length + bulkOrders.length;
    const totalSpent = orders
      .filter((order) => ['confirmed', 'completed'].includes(order.status))
      .reduce((sum, order) => sum + order.totalAmount, 0) +
      eventOrders
        .filter((order) => ['confirmed', 'completed'].includes(order.status))
        .reduce((sum, order) => sum + order.totalAmount, 0) +
      bulkOrders
        .filter((order) => ['confirmed', 'completed'].includes(order.status))
        .reduce((sum, order) => sum + order.totalAmount, 0);

    const itemCountMap = new Map<string, number>();
    for (const order of orders) {
      for (const item of order.items) {
        itemCountMap.set(item.foodName, (itemCountMap.get(item.foodName) || 0) + item.quantity);
      }
    }

    let favoriteItem = 'N/A';
    let maxCount = 0;
    for (const [name, count] of itemCountMap.entries()) {
      if (count > maxCount) {
        maxCount = count;
        favoriteItem = name;
      }
    }

    return {
      totalOrders,
      totalSpent,
      favoriteItem,
    };
  }, [orders, eventOrders, bulkOrders]);

  const getStatusBadge = (status: string) => {
    if (status === 'confirmed') {
      return <Badge className="bg-blue-100 text-blue-700 border-0">Confirmed</Badge>;
    }
    if (status === 'completed') {
      return <Badge className="bg-success-light text-success border-0">Completed</Badge>;
    }
    if (status === 'pending') {
      return <Badge className="bg-warning-light text-warning border-0">Pending</Badge>;
    }
    if (status === 'rejected') {
      return <Badge className="bg-danger-light text-danger border-0">Rejected</Badge>;
    }
    return <Badge className="bg-muted text-muted-foreground border-0">{status}</Badge>;
  };

  const allRecentOrders = [
    ...orders.map((order) => ({
      id: order.id,
      type: 'order' as const,
      date: order.createdAt,
      status: order.status,
      amount: order.totalAmount,
      itemCount: order.items.length,
      eventName: undefined,
      meetingTitle: undefined,
    })),
    ...eventOrders.map((event) => ({
      id: event.id,
      type: 'event' as const,
      date: event.createdAt,
      status: event.status,
      amount: event.totalAmount,
      itemCount: event.items?.length || 0,
      eventName: event.eventName,
      meetingTitle: undefined,
    })),
    ...bulkOrders.map((bulk) => ({
      id: bulk.id,
      type: 'bulk' as const,
      date: bulk.createdAt,
      status: bulk.status,
      amount: bulk.totalAmount,
      itemCount: bulk.items?.length || 0,
      eventName: undefined,
      meetingTitle: bulk.meetingTitle,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  const selectedRegularOrder =
    payingOrderId && payingOrderType === 'regular' ? orders.find((order) => order.id === payingOrderId) : null;
  const selectedEventOrder =
    payingOrderId && payingOrderType === 'event' ? eventOrders.find((order) => order.id === payingOrderId) : null;
  const selectedBulkOrder =
    payingOrderId && payingOrderType === 'bulk' ? bulkOrders.find((order) => order.id === payingOrderId) : null;

  const handlePayFromDashboard = async (phoneNumber: string) => {
    if (!payingOrderId || !payingOrderType) {
      throw new Error('No order selected for payment.');
    }

    const response = await paymentApi.createSslCommerzPayment({
      orderType: payingOrderType,
      orderId: payingOrderId,
      payerReference: phoneNumber,
    });

    const checkoutUrl = response.bkashURL || response.gatewayPageURL || response.GatewayPageURL;
    if (!checkoutUrl) {
      throw new Error('Unable to open bKash checkout URL.');
    }

    setPayingOrderId(null);
    setPayingOrderType(null);
    window.location.href = checkoutUrl;
  };

  const handleCancelOrder = async (orderId: string, type: 'regular' | 'event' | 'bulk') => {
    if (!window.confirm('Cancel this order?')) return;

    try {
      if (type === 'regular') {
        const response = await orderApi.cancelMine(orderId);
        setOrders((prev) => prev.map((order) => (order.id === orderId ? response.order : order)));
      } else if (type === 'event') {
        const response = await eventOrderApi.cancelMine(orderId);
        setEventOrders((prev) => prev.map((order) => (order.id === orderId ? response.eventOrder : order)));
      } else {
        const response = await bulkOrderApi.cancelMine(orderId);
        setBulkOrders((prev) => prev.map((order) => (order.id === orderId ? response.bulkOrder : order)));
      }
      toast.success('Order cancelled');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to cancel order');
    }
  };

  const handleDeleteVeryOldRecords = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldRecords(true);
    try {
      const [orderCleanup, eventCleanup, bulkCleanup] = await Promise.all([
        orderApi.cleanupMineOld(),
        eventOrderApi.cleanupMineOld(),
        bulkOrderApi.cleanupMineOld(),
      ]);
      await loadOrders(true);
      toast.success(
        `Deleted ${orderCleanup.deletedCount + eventCleanup.deletedCount + bulkCleanup.deletedCount} old record(s).`
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete old records');
    } finally {
      setIsDeletingOldRecords(false);
    }
  };

  const handleDeleteSelectedOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedOrderIds.length} selected order(s)?`)) return;

    setIsDeletingOldRecords(true);
    try {
      const toDelete = allRecentOrders.filter((o) => selectedOrderIds.includes(o.id));
      await Promise.all(
        toDelete.map((o) => {
          if (o.type === 'event') return eventOrderApi.deleteMine(o.id);
          if (o.type === 'bulk') return bulkOrderApi.deleteMine(o.id);
          return orderApi.deleteMine(o.id);
        })
      );
      await loadOrders(true);
      toast.success(`Deleted ${selectedOrderIds.length} order(s).`);
      setSelectedOrderIds([]);
      setIsSelectionMode(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete selected orders');
    } finally {
      setIsDeletingOldRecords(false);
    }
  };

  const toggleOrderSelection = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <EditProfileModal 
        open={editModalOpen} 
        onOpenChange={setEditModalOpen}
        onSuccess={handleProfileUpdate}
      />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <div className="rounded-2xl border border-navy/10 bg-gradient-to-r from-navy to-blue-700 text-white p-6 md:p-8">
              <h1 className="text-3xl md:text-4xl font-bold">Faculty Dashboard</h1>
              <p className="mt-2 text-blue-100">
                Premium dining services, profile controls, and a clear view of your recent activities.
              </p>
            </div>
          </div>

          <Card className="border-gray-200 mb-8 bg-gradient-to-r from-navy/5 to-blue-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-navy">Edit Profile</h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditModalOpen(true)}
                  className="border-navy text-navy hover:bg-navy/5"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-navy/10 rounded-lg">
                    <User className="w-5 h-5 text-navy" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 font-medium">NAME</p>
                    <p className="text-sm font-semibold text-navy">{currentUser?.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-navy/10 rounded-lg">
                    <Mail className="w-5 h-5 text-navy" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 font-medium">EMAIL</p>
                    <p className="text-sm font-semibold text-navy truncate">{currentUser?.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-navy/10 rounded-lg">
                    <MapPin className="w-5 h-5 text-navy" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 font-medium">UNIVERSITY</p>
                    <p className="text-sm font-semibold text-navy">{currentUser?.university}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-navy/10 rounded-lg">
                    <Building2 className="w-5 h-5 text-navy" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 font-medium">DEPARTMENT</p>
                    <p className="text-sm font-semibold text-navy">{currentUser?.department || 'Not set'}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Faculty Privileges Banner */}
          <Card className="mb-8 bg-gradient-to-r from-navy/5 to-blue-50 border-navy/20">
            <CardContent className="p-8">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-navy mb-3">Your Faculty Privileges</h2>
                  <ul className="space-y-2 text-navy/80">
                    <li className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-navy" />
                      <span>Extended ordering window until 10 PM (vs 7 PM for students)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Gift className="w-5 h-5 text-navy" />
                      <span>5% meal discount on orders with at least 5 unique items</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-navy" />
                      <span>Bulk meal ordering for departmental events</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-navy" />
                      <span>Priority meal preparation and reservation</span>
                    </li>
                  </ul>
                </div>
                <Badge className="bg-navy text-white px-4 py-2 text-lg">PREMIUM</Badge>
              </div>
            </CardContent>
          </Card>

          <div className="mb-12">
            <h2 className="text-2xl font-bold text-navy mb-8">Your Dining Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="border-gray-200 bg-white hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-navy/10 text-navy">
                      <Package className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-navy">{stats.totalOrders}</p>
                      <p className="text-gray-600 font-medium">Total Orders</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-gray-200 bg-white hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-success/10 text-success">
                      <TrendingUp className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-navy">৳{stats.totalSpent}</p>
                      <p className="text-gray-600 font-medium">Amount Spent</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-gray-200 bg-white hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-navy/10 text-navy">
                      <Gift className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-navy truncate">{stats.favoriteItem}</p>
                      <p className="text-gray-600 font-medium">Favorite Meal</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card className="border-gray-200">
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-3 text-navy text-xl">
                  <Clock className="w-6 h-6" />
                  Recent Orders & Activities
                </CardTitle>
                <DeleteOldAction
                  className="border-navy/40 text-navy hover:bg-navy/10"
                  loading={isDeletingOldRecords}
                  buttonLabel="Delete"
                  confirmLabel="Delete"
                  onConfirm={handleDeleteVeryOldRecords}
                  isSelectionMode={isSelectionMode}
                  onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedOrderIds([]); }}
                  onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedOrderIds([]); }}
                  selectedIds={selectedOrderIds}
                  totalCount={allRecentOrders.length}
                  onSelectAll={() => setSelectedOrderIds(allRecentOrders.map((o) => o.id))}
                  onDeselectAll={() => setSelectedOrderIds([])}
                  onConfirmSelected={handleDeleteSelectedOrders}
                />
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="py-8 text-center text-gray-600">Loading recent orders...</div>
              ) : allRecentOrders.length === 0 ? (
                <div className="py-8 text-center text-gray-600">No orders yet. Start ordering now!</div>
              ) : (
                <div className="space-y-4">
                  {allRecentOrders.map((order) => {
                    const isPaymentPending =
                      order.type === 'order'
                        ? orders.find((regular) => regular.id === order.id)?.paymentStatus === 'pending' &&
                          order.status === 'pending'
                        : order.type === 'event'
                        ? eventOrders.find((event) => event.id === order.id)?.paymentStatus === 'pending' &&
                          order.status === 'pending'
                        : bulkOrders.find((bulk) => bulk.id === order.id)?.paymentStatus === 'pending' &&
                          order.status === 'pending';

                    return (
                    <div
                      key={order.id}
                      className={`flex items-center justify-between p-6 rounded-xl border transition-colors ${
                        isSelectionMode && selectedOrderIds.includes(order.id)
                          ? 'bg-navy/5 border-navy/30'
                          : 'bg-slate-50 border-gray-200 hover:border-navy/20'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        {isSelectionMode && (
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer flex-shrink-0"
                            checked={selectedOrderIds.includes(order.id)}
                            onChange={() => toggleOrderSelection(order.id)}
                          />
                        )}
                        <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-white border border-navy/20">
                          {order.type === 'event' ? (
                            <Calendar className="w-6 h-6 text-navy" />
                          ) : order.type === 'bulk' ? (
                            <Users className="w-6 h-6 text-navy" />
                          ) : (
                            <Package className="w-6 h-6 text-navy" />
                          )}
                        </div>
                        <div>
                          <div className="mb-1">
                            <Badge className="bg-navy/10 text-navy border-0">
                              {order.type === 'event' ? (
                                <>
                                  <Calendar className="w-3 h-3 mr-1" />
                                  Event Catering
                                </>
                              ) : order.type === 'bulk' ? (
                                <>
                                  <Users className="w-3 h-3 mr-1" />
                                  Bulk Order
                                </>
                              ) : (
                                <>
                                  <UtensilsCrossed className="w-3 h-3 mr-1" />
                                  Food Order
                                </>
                              )}
                            </Badge>
                          </div>
                          <p className="font-semibold text-navy text-lg">
                            {order.type === 'event' 
                              ? order.eventName 
                              : order.type === 'bulk'
                              ? order.meetingTitle
                              : `ORD-${order.id.slice(0, 8).toUpperCase()}`}
                          </p>
                          <p className="text-gray-600">
                            {new Date(order.date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })} • {order.itemCount} items
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {getStatusBadge(order.status)}
                        <span className="font-bold text-navy text-lg">৳{order.amount}</span>
                        {isPaymentPending ? (
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => {
                                setPayingOrderId(order.id);
                                setPayingOrderType(
                                  order.type === 'event' ? 'event' : order.type === 'bulk' ? 'bulk' : 'regular'
                                );
                              }}
                            >
                              Proceed to Payment
                            </Button>
                            {(order.type === 'order' || order.type === 'bulk' || order.type === 'event') && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-danger hover:bg-danger/10"
                                onClick={() =>
                                  handleCancelOrder(
                                    order.id,
                                    order.type === 'bulk' ? 'bulk' : order.type === 'event' ? 'event' : 'regular'
                                  )
                                }
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-gray-200">
                <Button className="bg-navy hover:bg-navy/90 text-white w-full" asChild>
                  <Link to="/orders">View All Orders</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
      <PaymentModal
        isOpen={Boolean(payingOrderId && payingOrderType)}
        onClose={() => {
          setPayingOrderId(null);
          setPayingOrderType(null);
        }}
        totalAmount={
          selectedRegularOrder?.totalAmount || selectedEventOrder?.totalAmount || selectedBulkOrder?.totalAmount || 0
        }
        onPaymentSuccess={handlePayFromDashboard}
      />
    </div>
  );
};

export default FacultyDashboard;
