import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  User,
  Menu,
  X,
  LogOut,
  Calendar,
  ClipboardList,
  Camera,
  Bell,
  ShoppingCart,
  Loader2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getLocalUser, clearLocalUser, isAdminUser } from '@/lib/auth';
import { useCart } from '@/contexts/CartContext';
import {
  adminApi,
  bulkOrderApi,
  eventOrderApi,
  facultyApi,
  orderApi,
  ApiBulkOrder,
  ApiEventOrder,
  ApiFacultyReservation,
  ApiOrder,
} from '@/lib/api';

interface HeaderProps {
  isLoggedIn?: boolean;
  userName?: string;
  onLogout?: () => void;
  onOpenCart?: () => void;
  cartItemCount?: number;
  cartTotalAmount?: number;
}

type HeaderNotification = {
  id: string;
  title: string;
  description: string;
  timestamp: string;
};

const getOrderRef = (id: string) => id.slice(0, 8).toUpperCase();

const formatNotificationTime = (timestamp: string) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const buildRegularOrderNotifications = (orders: ApiOrder[]): HeaderNotification[] => {
  const notifications: HeaderNotification[] = [];

  orders.forEach((order) => {
    const ref = getOrderRef(order.id);

    notifications.push({
      id: `order-created-${order.id}`,
      title: 'Order placed',
      description: `Order #${ref} has been submitted.`,
      timestamp: order.createdAt,
    });

    if (order.status === 'confirmed') {
      notifications.push({
        id: `order-confirmed-${order.id}`,
        title: 'Order accepted',
        description: `Order #${ref} has been accepted by TSC.`,
        timestamp: order.updatedAt,
      });
    }

    if (order.status === 'completed') {
      notifications.push({
        id: `order-completed-${order.id}`,
        title: 'Order completed',
        description: `Order #${ref} is completed.`,
        timestamp: order.updatedAt,
      });
    }

    if (order.status === 'cancelled') {
      notifications.push({
        id: `order-cancelled-${order.id}`,
        title: 'Order cancelled',
        description: `Order #${ref} was cancelled.`,
        timestamp: order.updatedAt,
      });
    }

    if (order.paymentStatus === 'paid') {
      notifications.push({
        id: `order-paid-${order.id}`,
        title: 'Payment done',
        description: `Payment completed for order #${ref}.`,
        timestamp: order.updatedAt,
      });
    }
  });

  return notifications;
};

const buildEventNotifications = (eventOrders: ApiEventOrder[]): HeaderNotification[] => {
  const notifications: HeaderNotification[] = [];

  eventOrders.forEach((eventOrder) => {
    notifications.push({
      id: `event-created-${eventOrder.id}`,
      title: 'Event reservation done',
      description: `${eventOrder.eventName} reservation has been submitted.`,
      timestamp: eventOrder.createdAt,
    });

    if (eventOrder.status === 'confirmed') {
      notifications.push({
        id: `event-confirmed-${eventOrder.id}`,
        title: 'Event reservation accepted',
        description: `${eventOrder.eventName} has been confirmed.`,
        timestamp: eventOrder.updatedAt,
      });
    }

    if (eventOrder.status === 'completed') {
      notifications.push({
        id: `event-completed-${eventOrder.id}`,
        title: 'Event reservation completed',
        description: `${eventOrder.eventName} service is completed.`,
        timestamp: eventOrder.updatedAt,
      });
    }

    if (eventOrder.status === 'rejected') {
      notifications.push({
        id: `event-rejected-${eventOrder.id}`,
        title: 'Event reservation rejected',
        description: `${eventOrder.eventName} reservation was rejected.`,
        timestamp: eventOrder.updatedAt,
      });
    }

    if (eventOrder.paymentStatus === 'paid') {
      notifications.push({
        id: `event-paid-${eventOrder.id}`,
        title: 'Event payment done',
        description: `Payment completed for ${eventOrder.eventName}.`,
        timestamp: eventOrder.updatedAt,
      });
    }
  });

  return notifications;
};

const buildBulkOrderNotifications = (bulkOrders: ApiBulkOrder[]): HeaderNotification[] => {
  const notifications: HeaderNotification[] = [];

  bulkOrders.forEach((bulkOrder) => {
    notifications.push({
      id: `bulk-created-${bulkOrder.id}`,
      title: 'Bulk order placed',
      description: `${bulkOrder.meetingTitle} order has been submitted.`,
      timestamp: bulkOrder.createdAt,
    });

    if (bulkOrder.status === 'confirmed') {
      notifications.push({
        id: `bulk-confirmed-${bulkOrder.id}`,
        title: 'Bulk order accepted',
        description: `${bulkOrder.meetingTitle} has been accepted.`,
        timestamp: bulkOrder.updatedAt,
      });
    }

    if (bulkOrder.status === 'completed') {
      notifications.push({
        id: `bulk-completed-${bulkOrder.id}`,
        title: 'Bulk order completed',
        description: `${bulkOrder.meetingTitle} is completed.`,
        timestamp: bulkOrder.updatedAt,
      });
    }

    if (bulkOrder.status === 'rejected' || bulkOrder.status === 'cancelled') {
      notifications.push({
        id: `bulk-cancelled-${bulkOrder.id}`,
        title: 'Bulk order cancelled',
        description: `${bulkOrder.meetingTitle} was cancelled.`,
        timestamp: bulkOrder.updatedAt,
      });
    }

    if (bulkOrder.paymentStatus === 'paid') {
      notifications.push({
        id: `bulk-paid-${bulkOrder.id}`,
        title: 'Bulk order payment done',
        description: `Payment completed for ${bulkOrder.meetingTitle}.`,
        timestamp: bulkOrder.updatedAt,
      });
    }
  });

  return notifications;
};

const buildFacultyReservationNotifications = (
  reservations: ApiFacultyReservation[]
): HeaderNotification[] => {
  const notifications: HeaderNotification[] = [];

  reservations.forEach((reservation) => {
    notifications.push({
      id: `faculty-reservation-created-${reservation.id}`,
      title: 'Table reservation done',
      description: `Your ${reservation.diningZone} zone reservation is created.`,
      timestamp: reservation.createdAt,
    });

    if (reservation.status === 'checked-in') {
      notifications.push({
        id: `faculty-reservation-checked-in-${reservation.id}`,
        title: 'Reservation checked in',
        description: 'You have checked in to your reservation.',
        timestamp: reservation.updatedAt,
      });
    }

    if (reservation.status === 'completed') {
      notifications.push({
        id: `faculty-reservation-completed-${reservation.id}`,
        title: 'Reservation completed',
        description: 'Your table reservation is completed.',
        timestamp: reservation.updatedAt,
      });
    }

    if (reservation.status === 'cancelled') {
      notifications.push({
        id: `faculty-reservation-cancelled-${reservation.id}`,
        title: 'Reservation cancelled',
        description: 'Your table reservation has been cancelled.',
        timestamp: reservation.updatedAt,
      });
    }

    const pendingRequests = reservation.joinRequests.filter((request) => request.status === 'pending').length;
    if (pendingRequests > 0) {
      notifications.push({
        id: `faculty-reservation-pending-requests-${reservation.id}`,
        title: 'Collaboration requests pending',
        description: `${pendingRequests} student request(s) waiting for approval.`,
        timestamp: reservation.updatedAt,
      });
    }
  });

  return notifications;
};

const Header = ({
  isLoggedIn = false,
  userName = '',
  onLogout,
  onOpenCart,
  cartItemCount = 0,
  cartTotalAmount = 0,
}: HeaderProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [hiddenNotificationIds, setHiddenNotificationIds] = useState<string[]>([]);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
  const {
    totalItems: cartContextItems,
    discountedTotalAmount: cartContextDiscountedTotal,
  } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const currentUser = getLocalUser();
  const effectiveUserName = currentUser?.name ?? userName;
  const loggedIn = currentUser ? true : isLoggedIn;
  const adminUser = isAdminUser();
  const role = currentUser?.role;
  const hiddenNotificationsStorageKey = currentUser?.id
    ? `easymeals-hidden-notifications:${currentUser.id}:${role || 'unknown'}`
    : null;
  const effectiveCartItemCount = cartItemCount || cartContextItems;
  const effectiveCartTotalAmount = cartTotalAmount || cartContextDiscountedTotal;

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

  const navLinks = adminUser
    ? [
        { href: '/admin', label: 'Admin Portal', icon: ClipboardList },
        { href: '/gallery', label: 'Gallery', icon: Camera },
      ]
    : role === 'faculty'
    ? [
        { href: '/menu', label: 'Menu', icon: User },
        { href: '/faculty/bulk-orders', label: 'Bulk Orders', icon: ClipboardList },
        { href: '/faculty/reservations', label: 'Reservations', icon: Calendar },
        { href: '/orders', label: 'My Orders', icon: ClipboardList },
        { href: '/events', label: 'Event Catering', icon: Calendar },
        { href: '/gallery', label: 'Gallery', icon: Camera },
      ]
    : [
        { href: '/menu', label: 'Menu', icon: User },
        { href: '/orders', label: 'My Orders', icon: ClipboardList },
        { href: '/events', label: 'Event Catering', icon: Calendar },
        { href: '/gallery', label: 'Gallery', icon: Camera },
      ];

  useEffect(() => {
    let mounted = true;

    const loadNotifications = async () => {
      if (!loggedIn || !currentUser) {
        if (mounted) {
          setNotifications([]);
          setLoadingNotifications(false);
        }
        return;
      }

      setLoadingNotifications(true);

      try {
        const collected: HeaderNotification[] = [];

        if (role === 'admin') {
          const response = await adminApi.dashboard();
          const now = new Date().toISOString();

          if (response.stats.pendingOrders > 0) {
            collected.push({
              id: 'admin-pending-orders',
              title: 'Pending orders',
              description: `${response.stats.pendingOrders} order(s) are waiting for action.`,
              timestamp: now,
            });
          }

          if (response.stats.eventBookingRequests > 0) {
            collected.push({
              id: 'admin-event-requests',
              title: 'Event booking requests',
              description: `${response.stats.eventBookingRequests} event request(s) need review.`,
              timestamp: now,
            });
          }

          collected.push(...buildRegularOrderNotifications(response.recentOrders));
          collected.push(...buildEventNotifications(response.recentEventOrders));
        } else {
          const [regularOrdersResult, eventOrdersResult] = await Promise.allSettled([
            orderApi.listMine(),
            eventOrderApi.listMine(),
          ]);

          if (regularOrdersResult.status === 'fulfilled') {
            collected.push(...buildRegularOrderNotifications(regularOrdersResult.value.orders));
          }

          if (eventOrdersResult.status === 'fulfilled') {
            collected.push(...buildEventNotifications(eventOrdersResult.value.eventOrders));
          }

          if (role === 'faculty') {
            const [bulkOrdersResult, reservationsResult] = await Promise.allSettled([
              bulkOrderApi.listMine(),
              facultyApi.getReservations(),
            ]);

            if (bulkOrdersResult.status === 'fulfilled') {
              collected.push(...buildBulkOrderNotifications(bulkOrdersResult.value.bulkOrders));
            }

            if (reservationsResult.status === 'fulfilled') {
              collected.push(...buildFacultyReservationNotifications(reservationsResult.value.reservations));
            }
          }
        }

        const sorted = collected
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, 20);

        if (mounted) {
          setNotifications(sorted);
        }
      } catch {
        if (mounted) {
          setNotifications([]);
        }
      } finally {
        if (mounted) {
          setLoadingNotifications(false);
        }
      }
    };

    loadNotifications();

    return () => {
      mounted = false;
    };
  }, [loggedIn, currentUser?.id, role]);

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
  const visibleNotifications = useMemo(() => activeNotifications.slice(0, 8), [activeNotifications]);
  const notificationCount = activeNotifications.length;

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

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-xl border-b border-gray-200">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div>
              <span className="text-xl font-bold text-navy">TSC Dining</span>
              <p className="text-xs text-gray-600 font-medium">Engineering Institutions</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {loggedIn &&
              navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? 'bg-navy/10 text-navy'
                      : 'text-gray-600 hover:text-navy hover:bg-gray-50'
                  }`}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Link>
              ))}
          </nav>

          <div className="flex items-center gap-3">
            {loggedIn ? (
              <>
                {!adminUser && (
                  <Button
                    variant="outline"
                    className="inline-flex items-center gap-2 px-2 sm:px-3 text-xs sm:text-sm"
                    onClick={() => {
                      if (onOpenCart) {
                        onOpenCart();
                        return;
                      }
                      navigate('/menu');
                    }}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    View Cart ({effectiveCartItemCount}){' '}
                    {effectiveCartItemCount > 0 ? `• ৳${effectiveCartTotalAmount}` : ''}
                  </Button>
                )}

                {/* Notifications Bell - Visible beside user icon */}
                {!adminUser && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="relative" aria-label="Open notifications">
                        <Bell className="w-5 h-5 text-gray-600" />
                        {notificationCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-semibold">
                            {notificationCount > 9 ? '9+' : notificationCount}
                          </span>
                        )}
                      </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end" className="w-96 max-h-[420px] overflow-y-auto">
                      <DropdownMenuLabel className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Bell className="h-4 w-4" />
                          Notifications
                        </span>
                        <div className="flex items-center gap-2">
                          {notificationCount > 0 && (
                            <span className="text-xs text-muted-foreground">{notificationCount}</span>
                          )}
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

                      <div className="space-y-2 px-2 py-1">
                        {loadingNotifications ? (
                          <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Loading notifications...
                          </div>
                        ) : visibleNotifications.length > 0 ? (
                          visibleNotifications.map((notification) => (
                            <div
                              key={notification.id}
                              className={`rounded-md border p-2 transition ${
                                selectedNotificationIds.includes(notification.id)
                                  ? 'bg-navy/5 border-navy/30'
                                  : 'bg-muted/30 hover:bg-muted/50'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  type="checkbox"
                                  className="mt-1 h-3.5 w-3.5"
                                  checked={selectedNotificationIds.includes(notification.id)}
                                  onChange={() => toggleNotificationSelection(notification.id)}
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-foreground">{notification.title}</p>
                                  <p className="text-xs text-muted-foreground">{notification.description}</p>
                                  <p className="mt-1 text-[11px] text-muted-foreground">
                                    {formatNotificationTime(notification.timestamp)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="py-3 text-sm text-muted-foreground">No notifications yet.</p>
                        )}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}

                {/* User Profile Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                        <User className="h-4 w-4" />
                      </div>
                      <span className="hidden sm:inline text-sm font-medium">{effectiveUserName || 'Guest'}</span>
                    </Button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end" className="w-48">
                    {adminUser ? (
                      <>
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <ClipboardList className="mr-2 h-4 w-4" />
                          Admin Portal
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/gallery')}>
                          <Camera className="mr-2 h-4 w-4" />
                          Gallery
                        </DropdownMenuItem>
                      </>
                    ) : (
                      <>
                        <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                          <User className="mr-2 h-4 w-4" />
                          Dashboard
                        </DropdownMenuItem>
                      </>
                    )}

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={() => {
                        clearLocalUser();
                        if (onLogout) onLogout();
                        navigate('/login');
                      }}
                      className="text-red-600"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="text-gray-700 hover:text-navy"
                  onClick={() => navigate('/login')}
                >
                  Portal Access
                </Button>
                <Button className="bg-navy text-white hover:bg-navy/90" onClick={() => navigate('/signup')}>
                  Registration
                </Button>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && loggedIn && (
          <div className="md:hidden py-4 border-t border-border/50 animate-fade-in">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? 'bg-navy/10 text-navy'
                      : 'text-gray-600 hover:text-navy hover:bg-gray-50'
                  }`}
                >
                  <link.icon className="h-5 w-5" />
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
