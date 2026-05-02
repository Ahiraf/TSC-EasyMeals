import { useCallback, useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PaymentModal from '@/components/payment/PaymentModal';
import {
  Package,
  Clock,
  MapPin,
  Calendar,
  Users,
  Building2,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Loader2,
} from 'lucide-react';
import { orderApi, ApiOrder, eventOrderApi, ApiEventOrder, bulkOrderApi, ApiBulkOrder, paymentApi } from '@/lib/api';
import { toast } from 'sonner';
import { clearLocalUser, getLocalUser } from '@/lib/auth';
import { useLocation, useNavigate } from 'react-router-dom';
import DeleteOldAction from '@/components/common/DeleteOldAction';

type CombinedOrder = {
  id: string;
  type: 'regular' | 'event' | 'bulk';
  createdAt: string;
  status: string;
  totalAmount: number;
  data: ApiOrder | ApiEventOrder | ApiBulkOrder;
};

const Orders = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [orders, setOrders] = useState<CombinedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [isDeletingOldOrders, setIsDeletingOldOrders] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const currentUser = getLocalUser();
  const isFaculty = currentUser?.role === 'faculty';

  const loadOrders = useCallback(async () => {
    try {
      const [regularResponse, eventResponse] = await Promise.all([orderApi.listMine(), eventOrderApi.listMine()]);

      let combinedOrders: CombinedOrder[] = [
        ...regularResponse.orders.map((order) => ({
          id: order.id,
          type: 'regular' as const,
          createdAt: order.createdAt,
          status: order.status,
          totalAmount: order.totalAmount,
          data: order,
        })),
        ...eventResponse.eventOrders.map((event) => ({
          id: event.id,
          type: 'event' as const,
          createdAt: event.createdAt,
          status: event.status,
          totalAmount: event.totalAmount,
          data: event,
        })),
      ];

      if (isFaculty) {
        const bulkResponse = await bulkOrderApi.listMine();
        combinedOrders = [
          ...combinedOrders,
          ...bulkResponse.bulkOrders.map((bulk) => ({
            id: bulk.id,
            type: 'bulk' as const,
            createdAt: bulk.createdAt,
            status: bulk.status,
            totalAmount: bulk.totalAmount,
            data: bulk,
          })),
        ];
      }

      combinedOrders = combinedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setOrders(combinedOrders);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load orders';
      toast.error(message);
      if (
        message.toLowerCase().includes('session') ||
        message.toLowerCase().includes('authentication') ||
        message.toLowerCase().includes('token')
      ) {
        clearLocalUser();
        navigate('/login', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [isFaculty, navigate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const bkashStatus = params.get('bkash');
    const bkashMessage = params.get('message');

    if (!bkashStatus) return;

    const normalizedStatus = bkashStatus.toLowerCase();

    if (normalizedStatus === 'success' || normalizedStatus === 'successful') {
      toast.success(bkashMessage || 'bKash payment completed successfully.');
    } else if (normalizedStatus === 'cancel' || normalizedStatus === 'cancelled') {
      toast.info(bkashMessage || 'bKash payment was cancelled.');
    } else {
      toast.error(bkashMessage || 'bKash payment failed.');
    }

    const cleanupTimer = window.setTimeout(() => {
      navigate(location.pathname, { replace: true });
    }, 150);

    return () => window.clearTimeout(cleanupTimer);
  }, [location.pathname, location.search, navigate]);

  const paymentOrder = payingOrderId ? orders.find((order) => order.id === payingOrderId) : null;
  const paymentRegularOrder = paymentOrder && paymentOrder.type === 'regular' ? (paymentOrder.data as ApiOrder) : null;
  const paymentEventOrder = paymentOrder && paymentOrder.type === 'event' ? (paymentOrder.data as ApiEventOrder) : null;
  const paymentBulkOrder = paymentOrder && paymentOrder.type === 'bulk' ? (paymentOrder.data as ApiBulkOrder) : null;

  const handlePaymentSuccess = async (phoneNumber: string) => {
    if (!paymentOrder) {
      throw new Error('Order not found for payment.');
    }

    try {
      if (paymentOrder.type !== 'regular' && paymentOrder.type !== 'bulk' && paymentOrder.type !== 'event') {
        throw new Error('This order type is not payable.');
      }

      const response = await paymentApi.createSslCommerzPayment({
        orderType: paymentOrder.type,
        orderId: paymentOrder.id,
        payerReference: phoneNumber,
      });

      const checkoutUrl = response.bkashURL || response.gatewayPageURL || response.GatewayPageURL;
      if (!checkoutUrl) {
        throw new Error('Unable to open bKash checkout URL.');
      }

      setPayingOrderId(null);
      window.location.href = checkoutUrl;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Payment failed');
    }
  };

  const handleCancelOrder = async (order: CombinedOrder) => {
    if (!window.confirm('Cancel this order?')) return;

    try {
      if (order.type === 'regular') {
        const response = await orderApi.cancelMine(order.id);
        setOrders((prev) =>
          prev.map((item) =>
            item.id === order.id
              ? { ...item, status: response.order.status, data: response.order }
              : item
          )
        );
      } else if (order.type === 'bulk') {
        const response = await bulkOrderApi.cancelMine(order.id);
        setOrders((prev) =>
          prev.map((item) =>
            item.id === order.id
              ? { ...item, status: response.bulkOrder.status, data: response.bulkOrder }
              : item
          )
        );
      } else {
        const response = await eventOrderApi.cancelMine(order.id);
        setOrders((prev) =>
          prev.map((item) =>
            item.id === order.id
              ? { ...item, status: response.eventOrder.status, data: response.eventOrder }
              : item
          )
        );
      }

      toast.success('Order cancelled successfully.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to cancel order');
    }
  };

  const handleDeleteVeryOldOrders = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldOrders(true);
    try {
      const cleanupCalls = [orderApi.cleanupMineOld(), eventOrderApi.cleanupMineOld()];
      if (isFaculty) {
        cleanupCalls.push(bulkOrderApi.cleanupMineOld());
      }

      const results = await Promise.all(cleanupCalls);
      const deletedCount = results.reduce((sum, result) => sum + (result.deletedCount || 0), 0);
      await loadOrders();
      toast.success(`Deleted ${deletedCount} old record(s).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete old orders');
    } finally {
      setIsDeletingOldOrders(false);
    }
  };

  const handleDeleteSelectedOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedOrderIds.length} selected order(s)?`)) return;

    setIsDeletingOldOrders(true);
    try {
      // Group by type for correct API calls
      const toDelete = orders.filter((o) => selectedOrderIds.includes(o.id));
      await Promise.all(
        toDelete.map((o) => {
          if (o.type === 'event') return eventOrderApi.deleteMine(o.id);
          if (o.type === 'bulk') return bulkOrderApi.deleteMine(o.id);
          return orderApi.deleteMine(o.id);
        })
      );
      setOrders((prev) => prev.filter((o) => !selectedOrderIds.includes(o.id)));
      toast.success(`Deleted ${selectedOrderIds.length} order(s).`);
      setSelectedOrderIds([]);
      setIsSelectionMode(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete selected orders');
    } finally {
      setIsDeletingOldOrders(false);
    }
  };

  const toggleOrderSelection = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === 'completed' || status === 'confirmed') {
      return (
        <Badge className="bg-success-light text-success border-0">
          <Check className="w-3 h-3 mr-1" />
          {status === 'confirmed' ? 'Confirmed' : 'Completed'}
        </Badge>
      );
    }

    if (status === 'cancelled' || status === 'rejected') {
      return (
        <Badge className="bg-danger-light text-danger border-0">
          <X className="w-3 h-3 mr-1" />
          {status === 'cancelled' ? 'Cancelled' : 'Rejected'}
        </Badge>
      );
    }

    return (
      <Badge className="bg-warning-light text-warning border-0">
        <Clock className="w-3 h-3 mr-1" />
        Pending
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Student'} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">My Orders & Bookings</h1>
              <p className="text-muted-foreground">
                {isFaculty
                  ? 'View your meal orders, event catering, and bulk meeting orders'
                  : 'View your meal orders and event catering bookings'}
              </p>
            </div>
            <DeleteOldAction
              className="text-navy hover:bg-navy/10 border-navy/40"
              loading={isDeletingOldOrders}
              buttonLabel="Delete"
              confirmLabel="Delete"
              onConfirm={handleDeleteVeryOldOrders}
              isSelectionMode={isSelectionMode}
              onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedOrderIds([]); }}
              onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedOrderIds([]); }}
              selectedIds={selectedOrderIds}
              totalCount={orders.length}
              onSelectAll={() => setSelectedOrderIds(orders.map((o) => o.id))}
              onDeselectAll={() => setSelectedOrderIds([])}
              onConfirmSelected={handleDeleteSelectedOrders}
            />
          </div>

          {loading ? (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const isRegular = order.type === 'regular';
                const isEvent = order.type === 'event';
                const isBulk = order.type === 'bulk';
                const regularData = isRegular ? (order.data as ApiOrder) : null;
                const eventData = isEvent ? (order.data as ApiEventOrder) : null;
                const bulkData = isBulk ? (order.data as ApiBulkOrder) : null;
                const paymentStatus = isRegular
                  ? regularData?.paymentStatus
                  : isEvent
                  ? eventData?.paymentStatus
                  : bulkData?.paymentStatus;
                const canShowPaymentActions = paymentStatus === 'pending' && order.status === 'pending';
                const isSelected = selectedOrderIds.includes(order.id);

                return (
                  <div
                    key={order.id}
                    className={`bg-card rounded-2xl border overflow-hidden transition-colors ${
                      isSelectionMode && isSelected
                        ? 'border-navy/50 bg-navy/5'
                        : 'border-border/50'
                    }`}
                  >
                    <button
                      onClick={() =>
                        isSelectionMode
                          ? toggleOrderSelection(order.id)
                          : setExpandedOrder(expandedOrder === order.id ? null : order.id)
                      }
                      className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {isSelectionMode && (
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer flex-shrink-0"
                            checked={isSelected}
                            onChange={() => toggleOrderSelection(order.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        )}
                        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-primary text-primary-foreground">
                          {isRegular ? (
                            <Package className="w-6 h-6" />
                          ) : isEvent ? (
                            <Calendar className="w-6 h-6" />
                          ) : (
                            <Users className="w-6 h-6" />
                          )}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-foreground">
                            {isRegular
                              ? `ORD-${order.id.slice(0, 8).toUpperCase()}`
                              : isEvent
                              ? eventData?.eventName || 'Event'
                              : bulkData?.meetingTitle || 'Bulk Order'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {isRegular ? 'Food Order' : isEvent ? 'Event Catering' : 'Meeting Order'} •{' '}
                            {new Date(order.createdAt).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {getStatusBadge(order.status)}
                        <span className="font-semibold text-gradient">৳{order.totalAmount}</span>
                        {expandedOrder === order.id ? (
                          <ChevronUp className="w-5 h-5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {expandedOrder === order.id && (
                      <div className="p-4 pt-0 border-t border-border animate-fade-in">
                        {isRegular && regularData ? (
                          <>
                            <div className="space-y-2 mb-4">
                              {regularData.items.map((item, index) => (
                                <div key={`${order.id}-${index}`} className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">
                                    {item.quantity}x {item.foodName}
                                  </span>
                                  <span className="font-medium">৳{item.price * item.quantity}</span>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-col gap-3 text-sm">
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-secondary" />
                                <span className="text-muted-foreground">
                                  Pickup:{' '}
                                  {new Date(regularData.pickupTime || regularData.createdAt).toLocaleTimeString(
                                    'en-US',
                                    {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true,
                                    }
                                  )}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-secondary" />
                                <span className="text-muted-foreground">{regularData.pickupLocation}</span>
                              </div>
                              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                                <span className="text-muted-foreground">Payment Status</span>
                                <Badge
                                  className={
                                    regularData.paymentStatus === 'paid'
                                      ? 'bg-success-light text-success border-0'
                                      : 'bg-warning-light text-warning border-0'
                                  }
                                >
                                  {regularData.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                                </Badge>
                              </div>
                            </div>

                            {canShowPaymentActions && (
                              <div className="mt-4 p-3 rounded-lg bg-warning-light/50 border border-warning/30">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                  <div className="text-sm text-muted-foreground">
                                    Payment pending
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="sm"
                                      className="bg-navy text-white hover:bg-navy/90"
                                      onClick={() => setPayingOrderId(order.id)}
                                    >
                                      Proceed to Payment
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-danger/40 text-danger hover:bg-danger/10"
                                      onClick={() => handleCancelOrder(order)}
                                    >
                                      Cancel Order
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        ) : isEvent && eventData ? (
                          <>
                            <div className="mb-4 space-y-3">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-secondary" />
                                <span className="text-sm text-muted-foreground">
                                  Event Date:{' '}
                                  <span className="font-medium text-foreground">
                                    {new Date(eventData.eventDate).toLocaleDateString('en-US', {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric',
                                    })}
                                  </span>
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-secondary" />
                                <span className="text-sm text-muted-foreground">
                                  Venue: <span className="font-medium text-foreground">{eventData.venue}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-secondary" />
                                <span className="text-sm text-muted-foreground">
                                  Guests:{' '}
                                  <span className="font-medium text-foreground">{eventData.totalQuantity}</span>
                                </span>
                              </div>
                              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                                <span className="text-sm text-muted-foreground">Payment Status</span>
                                <Badge
                                  className={
                                    eventData.paymentStatus === 'paid'
                                      ? 'bg-success-light text-success border-0'
                                      : 'bg-warning-light text-warning border-0'
                                  }
                                >
                                  {eventData.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                                </Badge>
                              </div>
                            </div>

                            {eventData.items && eventData.items.length > 0 && (
                              <div className="mb-4">
                                <p className="text-sm font-medium text-foreground mb-2">Menu Items:</p>
                                <div className="space-y-1">
                                  {eventData.items.map((item, index) => (
                                    <div key={`${order.id}-${index}`} className="flex justify-between text-sm">
                                      <span className="text-muted-foreground">
                                        {item.quantity}x {item.name}
                                      </span>
                                      <span className="font-medium">৳{item.price * item.quantity}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {eventData.notes && (
                              <div className="mb-4">
                                <p className="text-sm font-medium text-foreground mb-1">Special Requests:</p>
                                <p className="text-sm text-muted-foreground italic">{eventData.notes}</p>
                              </div>
                            )}

                            {canShowPaymentActions && (
                              <div className="mt-4 p-3 rounded-lg bg-warning-light/50 border border-warning/30">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                  <div className="text-sm text-muted-foreground">
                                    Payment pending
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="sm"
                                      className="bg-navy text-white hover:bg-navy/90"
                                      onClick={() => setPayingOrderId(order.id)}
                                    >
                                      Proceed to Payment
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-danger/40 text-danger hover:bg-danger/10"
                                      onClick={() => handleCancelOrder(order)}
                                    >
                                      Cancel Order
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        ) : isBulk && bulkData ? (
                          <>
                            <div className="mb-4 space-y-3">
                              <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-secondary" />
                                <span className="text-sm text-muted-foreground">
                                  Location:{' '}
                                  <span className="font-medium text-foreground">
                                    {bulkData.location === 'department' ? 'Department' : 'TSC Quiet Zone'}
                                  </span>
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-secondary" />
                                <span className="text-sm text-muted-foreground">
                                  Meeting Date:{' '}
                                  <span className="font-medium text-foreground">
                                    {new Date(bulkData.meetingDate).toLocaleDateString('en-US', {
                                      weekday: 'short',
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                    })}{' '}
                                    at {bulkData.meetingTime}
                                  </span>
                                </span>
                              </div>
                              {bulkData.attendees > 0 && (
                                <div className="flex items-center gap-2">
                                  <Users className="w-4 h-4 text-secondary" />
                                  <span className="text-sm text-muted-foreground">
                                    Attendees:{' '}
                                    <span className="font-medium text-foreground">{bulkData.attendees}</span>
                                  </span>
                                </div>
                              )}
                            </div>

                            {bulkData.items && bulkData.items.length > 0 && (
                              <div className="mb-4">
                                <p className="text-sm font-medium text-foreground mb-2">Menu Items:</p>
                                <div className="space-y-1">
                                  {bulkData.items.map((item, index) => (
                                    <div key={`${order.id}-${index}`} className="flex justify-between text-sm">
                                      <span className="text-muted-foreground">
                                        {item.quantity}x {item.name}
                                      </span>
                                      <span className="font-medium">৳{item.price * item.quantity}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mb-4 pt-4 border-t border-border space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Meal Subtotal:</span>
                                <span className="font-medium">৳{bulkData.mealSubtotal}</span>
                              </div>
                              {bulkData.quietZoneCost > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Quiet Zone Booking:</span>
                                  <span className="font-medium">৳{bulkData.quietZoneCost}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2 mb-4">
                              <span className="text-sm text-muted-foreground">Payment Status</span>
                              <Badge
                                className={
                                  bulkData.paymentStatus === 'paid'
                                    ? 'bg-success-light text-success border-0'
                                    : 'bg-warning-light text-warning border-0'
                                }
                              >
                                {bulkData.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                              </Badge>
                            </div>

                            {bulkData.notes && (
                              <div className="mb-4">
                                <p className="text-sm font-medium text-foreground mb-1">Special Notes:</p>
                                <p className="text-sm text-muted-foreground italic">{bulkData.notes}</p>
                              </div>
                            )}

                            {canShowPaymentActions && (
                              <div className="mt-4 p-3 rounded-lg bg-warning-light/50 border border-warning/30">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                  <div className="text-sm text-muted-foreground">
                                    Payment pending
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="sm"
                                      className="bg-navy text-white hover:bg-navy/90"
                                      onClick={() => setPayingOrderId(order.id)}
                                    >
                                      Proceed to Payment
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-danger/40 text-danger hover:bg-danger/10"
                                      onClick={() => handleCancelOrder(order)}
                                    >
                                      Cancel Order
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!loading && orders.length === 0 && (
            <div className="text-center py-16">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">No orders yet</h3>
              <p className="text-muted-foreground mb-6">Start ordering from the menu or book an event</p>
              <div className="flex gap-3 justify-center flex-wrap">
                <Button variant="coral" asChild>
                  <a href="/menu">Browse Menu</a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="/events">Book Event</a>
                </Button>
                {isFaculty && (
                  <Button variant="outline" asChild>
                    <a href="/faculty/bulk-orders">Bulk Order</a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <PaymentModal
        isOpen={Boolean(paymentOrder && (paymentRegularOrder || paymentBulkOrder || paymentEventOrder))}
        onClose={() => setPayingOrderId(null)}
        totalAmount={paymentRegularOrder?.totalAmount || paymentBulkOrder?.totalAmount || paymentEventOrder?.totalAmount || 0}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <Footer />
    </div>
  );
};

export default Orders;
