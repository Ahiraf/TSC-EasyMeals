import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Bell, LogOut, User } from 'lucide-react';
import { getLocalUser, clearLocalUser } from '@/lib/auth';
import {
  ApiBulkOrder,
  ApiEventOrder,
  ApiFacultyReservation,
  ApiOrder,
  adminApi,
  bulkOrderApi,
  eventOrderApi,
  orderApi,
} from '@/lib/api';

type AdminNotification = {
  id: string;
  title: string;
  description: string;
  route: string;
  createdAt: string;
};

const getPaymentLabel = (paymentStatus: 'pending' | 'paid') =>
  paymentStatus === 'paid' ? 'Paid' : 'Unpaid';

const buildRegularOrderNotifications = (orders: ApiOrder[]): AdminNotification[] => {
  const notifications: AdminNotification[] = [];

  orders.forEach((order) => {
    if (order.status === 'pending') {
      notifications.push({
        id: `regular-pending-${order.id}`,
        title: `Food order pending (${getPaymentLabel(order.paymentStatus)})`,
        description: `${order.user?.name || 'A user'} placed an order for ৳${order.totalAmount}.`,
        route: '/admin/orders',
        createdAt: order.updatedAt || order.createdAt,
      });
    }

    if (order.status === 'confirmed') {
      notifications.push({
        id: `regular-confirmed-${order.id}`,
        title: `Food order accepted (${getPaymentLabel(order.paymentStatus)})`,
        description: `Order ${order.id.slice(0, 8)} is accepted and waiting for completion.`,
        route: '/admin/orders',
        createdAt: order.updatedAt || order.createdAt,
      });
    }

    if (order.status === 'cancelled') {
      notifications.push({
        id: `regular-cancelled-${order.id}`,
        title: `Food order cancelled (${getPaymentLabel(order.paymentStatus)})`,
        description: `Order ${order.id.slice(0, 8)} was cancelled.`,
        route: '/admin/orders',
        createdAt: order.updatedAt || order.createdAt,
      });
    }
  });

  return notifications;
};

const buildEventNotifications = (events: ApiEventOrder[]): AdminNotification[] => {
  const notifications: AdminNotification[] = [];

  events.forEach((eventOrder) => {
    if (eventOrder.status === 'pending') {
      notifications.push({
        id: `event-pending-${eventOrder.id}`,
        title: `Event booking pending (${getPaymentLabel(eventOrder.paymentStatus)})`,
        description: `${eventOrder.eventName} at ${eventOrder.venue} needs review.`,
        route: '/admin/events',
        createdAt: eventOrder.updatedAt || eventOrder.createdAt,
      });
    }

    if (eventOrder.status === 'confirmed' && eventOrder.paymentStatus === 'pending') {
      notifications.push({
        id: `event-payment-pending-${eventOrder.id}`,
        title: 'Event booking confirmed but unpaid',
        description: `${eventOrder.eventName} is approved but payment is still pending.`,
        route: '/admin/events',
        createdAt: eventOrder.updatedAt || eventOrder.createdAt,
      });
    }

    if (eventOrder.status === 'rejected') {
      notifications.push({
        id: `event-rejected-${eventOrder.id}`,
        title: `Event booking rejected (${getPaymentLabel(eventOrder.paymentStatus)})`,
        description: `${eventOrder.eventName} was rejected.`,
        route: '/admin/events',
        createdAt: eventOrder.updatedAt || eventOrder.createdAt,
      });
    }
  });

  return notifications;
};

const buildBulkOrderNotifications = (bulkOrders: ApiBulkOrder[]): AdminNotification[] => {
  const notifications: AdminNotification[] = [];

  bulkOrders.forEach((bulkOrder) => {
    if (bulkOrder.status === 'pending') {
      notifications.push({
        id: `bulk-pending-${bulkOrder.id}`,
        title: `Bulk order pending (${getPaymentLabel(bulkOrder.paymentStatus)})`,
        description: `${bulkOrder.meetingTitle} requires admin action.`,
        route: '/admin/payments',
        createdAt: bulkOrder.updatedAt || bulkOrder.createdAt,
      });
    }

    if (bulkOrder.status === 'confirmed' && bulkOrder.paymentStatus === 'pending') {
      notifications.push({
        id: `bulk-payment-pending-${bulkOrder.id}`,
        title: 'Bulk order confirmed but unpaid',
        description: `${bulkOrder.meetingTitle} is confirmed, payment still pending.`,
        route: '/admin/payments',
        createdAt: bulkOrder.updatedAt || bulkOrder.createdAt,
      });
    }

    if (bulkOrder.status === 'cancelled') {
      notifications.push({
        id: `bulk-cancelled-${bulkOrder.id}`,
        title: `Bulk order cancelled (${getPaymentLabel(bulkOrder.paymentStatus)})`,
        description: `${bulkOrder.meetingTitle} was cancelled.`,
        route: '/admin/payments',
        createdAt: bulkOrder.updatedAt || bulkOrder.createdAt,
      });
    }
  });

  return notifications;
};

const buildFacultyReservationNotifications = (
  reservations: ApiFacultyReservation[]
): AdminNotification[] => {
  const notifications: AdminNotification[] = [];

  reservations.forEach((reservation) => {
    const user =
      reservation.user && typeof reservation.user !== 'string' ? reservation.user.name : 'Faculty member';
    if (reservation.status === 'reserved') {
      notifications.push({
        id: `faculty-reserved-${reservation.id}`,
        title: 'Faculty table reservation pending',
        description: `${user} reserved ${reservation.diningZone} zone on ${new Date(
          reservation.reservedDate
        ).toLocaleDateString()}.`,
        route: '/admin/faculty-reservations',
        createdAt: reservation.updatedAt || reservation.createdAt,
      });
    }
  });

  return notifications;
};

const AdminTopbar = () => {
  const navigate = useNavigate();
  const currentUser = getLocalUser();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [hiddenNotificationIds, setHiddenNotificationIds] = useState<string[]>([]);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
  const hiddenNotificationsStorageKey = currentUser?.id
    ? `easymeals-hidden-admin-notifications:${currentUser.id}`
    : null;

  useEffect(() => {
    if (!hiddenNotificationsStorageKey) {
      setHiddenNotificationIds([]);
      return;
    }

    try {
      const raw = window.localStorage.getItem(hiddenNotificationsStorageKey);
      if (!raw) {
        setHiddenNotificationIds([]);
        return;
      }
      const parsed = JSON.parse(raw);
      setHiddenNotificationIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setHiddenNotificationIds([]);
    }
  }, [hiddenNotificationsStorageKey]);

  useEffect(() => {
    const loadNotifications = async () => {
      setIsLoadingNotifications(true);
      try {
        const [
          ordersResponse,
          cancelledOrdersResponse,
          eventsResponse,
          bulkResponse,
          cancelledBulkResponse,
          facultyReservationsResponse,
        ] = await Promise.all([
          orderApi.listAdmin(),
          orderApi.listAdmin({ status: 'cancelled' }),
          eventOrderApi.listAdmin(),
          bulkOrderApi.listAdmin(),
          bulkOrderApi.listAdmin({ status: 'cancelled' }),
          adminApi.listFacultyReservations({ status: 'reserved' }),
        ]);

        const allRegularOrders = [...ordersResponse.orders, ...cancelledOrdersResponse.orders];
        const allBulkOrders = [...bulkResponse.bulkOrders, ...cancelledBulkResponse.bulkOrders];

        const nextNotifications = [
          ...buildRegularOrderNotifications(allRegularOrders),
          ...buildEventNotifications(eventsResponse.eventOrders),
          ...buildBulkOrderNotifications(allBulkOrders),
          ...buildFacultyReservationNotifications(facultyReservationsResponse.reservations),
        ]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 20);

        setNotifications(nextNotifications);
      } catch {
        setNotifications([]);
      } finally {
        setIsLoadingNotifications(false);
      }
    };

    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 20000);
    return () => window.clearInterval(intervalId);
  }, []);

  const handleLogout = () => {
    clearLocalUser();
    navigate('/login');
  };

  const persistHiddenNotificationIds = (ids: string[]) => {
    setHiddenNotificationIds(ids);
    if (!hiddenNotificationsStorageKey) return;
    window.localStorage.setItem(hiddenNotificationsStorageKey, JSON.stringify(ids));
  };

  const handleDeleteSelectedNotifications = () => {
    if (selectedNotificationIds.length === 0) return;
    const nextHiddenIds = Array.from(new Set([...hiddenNotificationIds, ...selectedNotificationIds]));
    persistHiddenNotificationIds(nextHiddenIds);
    setSelectedNotificationIds([]);
  };

  const activeNotifications = useMemo(
    () => notifications.filter((notification) => !hiddenNotificationIds.includes(notification.id)),
    [notifications, hiddenNotificationIds]
  );
  const visibleNotifications = useMemo(() => activeNotifications.slice(0, 20), [activeNotifications]);

  useEffect(() => {
    const visibleIds = new Set(visibleNotifications.map((notification) => notification.id));
    setSelectedNotificationIds((prev) => prev.filter((id) => visibleIds.has(id)));
  }, [visibleNotifications]);

  const toggleNotificationSelection = (id: string) => {
    setSelectedNotificationIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectModeChange = (mode: string) => {
    if (mode === 'all') {
      setSelectedNotificationIds(visibleNotifications.map((notification) => notification.id));
      return;
    }
    setSelectedNotificationIds([]);
  };

  const notificationCount = useMemo(() => activeNotifications.length, [activeNotifications]);

  return (
    <header className="fixed top-0 right-0 left-0 md:left-64 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 z-40">
      <div className="hidden md:block">
        <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
      </div>

      <div className="flex items-center gap-4 ml-auto">
        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Open notifications">
              <Bell className="w-5 h-5 text-gray-600" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-danger text-white text-[10px] flex items-center justify-center">
                  {notificationCount > 9 ? '9+' : notificationCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-96 max-h-[420px] overflow-y-auto">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Recent admin notifications</span>
              <div className="flex items-center gap-2">
                <select
                  defaultValue=""
                  className="h-7 rounded border border-input bg-background px-2 text-[11px]"
                  onChange={(e) => handleSelectModeChange(e.target.value)}
                >
                  <option value="">Select</option>
                  <option value="all">All</option>
                  <option value="none">None</option>
                </select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] text-navy hover:bg-navy/10 border-navy/30"
                  disabled={selectedNotificationIds.length === 0}
                  onClick={handleDeleteSelectedNotifications}
                >
                  Delete
                </Button>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isLoadingNotifications && (
              <DropdownMenuItem disabled>Loading notifications...</DropdownMenuItem>
            )}
            {!isLoadingNotifications && activeNotifications.length === 0 && (
              <DropdownMenuItem disabled>No active notifications</DropdownMenuItem>
            )}
            {!isLoadingNotifications &&
              visibleNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`mx-2 mb-2 rounded-md border p-2 ${
                    selectedNotificationIds.includes(notification.id)
                      ? 'bg-navy/5 border-navy/30'
                      : 'bg-muted/30'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1 h-3.5 w-3.5"
                      checked={selectedNotificationIds.includes(notification.id)}
                      onChange={() => toggleNotificationSelection(notification.id)}
                    />
                    <Link to={notification.route} className="block min-w-0 space-y-1">
                      <p className="text-sm font-medium text-foreground leading-tight">{notification.title}</p>
                      <p className="text-xs text-muted-foreground leading-tight">{notification.description}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(notification.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </Link>
                  </div>
                </div>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-white text-sm font-semibold">
                {currentUser?.name?.[0]?.toUpperCase() || 'A'}
              </div>
              <span className="hidden sm:inline text-sm font-medium">{currentUser?.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem disabled>
              <User className="mr-2 h-4 w-4" />
              <span>{currentUser?.email}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/admin/profile">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default AdminTopbar;
