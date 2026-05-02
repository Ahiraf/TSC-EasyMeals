import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import StatCard from '@/components/admin/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart, TrendingUp, Calendar, CreditCard, Users, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi, ApiEventOrder, ApiFacultyReservation, ApiOrder } from '@/lib/api';
import EditProfileModal from '@/components/profile/EditProfileModal';
import { getLocalUser } from '@/lib/auth';

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [eventOrders, setEventOrders] = useState<ApiEventOrder[]>([]);
  const [facultyReservations, setFacultyReservations] = useState<ApiFacultyReservation[]>([]);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(getLocalUser());
  const [stats, setStats] = useState({
    totalOrdersToday: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    eventBookingRequests: 0,
    facultyReservationRequests: 0,
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      const data = await adminApi.dashboard();
      setOrders(data.recentOrders);
      setEventOrders(data.recentEventOrders);
      setFacultyReservations(data.recentFacultyReservations || []);
      setStats(data.stats);
    } catch (err) {
      console.error(err);
      toast.error('Error loading dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const refreshDashboard = () => {
      void fetchDashboardData();
    };

    const interval = window.setInterval(refreshDashboard, 10000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshDashboard();
      }
    };

    window.addEventListener('focus', refreshDashboard);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshDashboard);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [fetchDashboardData]);

  const getRoleText = (role: string) => {
    return role === 'faculty' ? 'Faculty' : 'Student';
  };

  const getRoleBadgeStyle = (role: string) => {
    if (role === 'faculty') {
      return 'bg-navy/10 text-navy';
    }
    return 'bg-navy/5 text-navy';
  };

  const getStatusBadge = (status: string) => {
    if (status === 'confirmed' || status === 'completed') {
      return (
        <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-success/10 text-success">
          ✓ {status === 'completed' ? 'Completed' : 'Accepted'}
        </span>
      );
    }
    if (status === 'cancelled' || status === 'rejected') {
      return (
        <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-danger/10 text-danger">
          ✗ Rejected
        </span>
      );
    }
    return (
      <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-warning/10 text-warning">
        ⏱ Pending
      </span>
    );
  };

  const handleProfileUpdate = () => {
    setCurrentUser(getLocalUser());
  };

  return (
    <AdminLayout>
      <EditProfileModal open={editModalOpen} onOpenChange={setEditModalOpen} onSuccess={handleProfileUpdate} />
      <div className="space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Welcome back, {currentUser?.name || 'Admin'}! Here&apos;s your cafeteria overview.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="outline" className="border-navy text-navy hover:bg-navy/10" onClick={() => setEditModalOpen(true)}>
              Edit Profile
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
          <StatCard
            title="Today's Orders"
            value={stats.totalOrdersToday}
            color="navy"
            icon={<ShoppingCart className="w-6 h-6" />}
          />
          <StatCard
            title="Pending Orders"
            value={stats.pendingOrders}
            color="navy"
            icon={<ShoppingCart className="w-6 h-6" />}
          />
          <StatCard
            title="Completed Orders"
            value={stats.completedOrders}
            color="navy"
            icon={<TrendingUp className="w-6 h-6" />}
          />
          <StatCard
            title="Total Revenue"
            value={`৳${stats.totalRevenue}`}
            color="navy"
            icon={<CreditCard className="w-6 h-6" />}
          />
          <StatCard
            title="Event Bookings"
            value={stats.eventBookingRequests}
            color="navy"
            icon={<Calendar className="w-6 h-6" />}
          />
          <StatCard
            title="Faculty Reservations"
            value={stats.facultyReservationRequests}
            color="navy"
            icon={<Users className="w-6 h-6" />}
          />
        </div>

        {/* Recent Activity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Orders */}
          <Card className="border-gray-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Recent Orders (Students & Faculty)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {loading ? (
                  <p className="text-sm text-gray-500">Loading...</p>
                ) : orders.length === 0 ? (
                  <p className="text-sm text-gray-500">No orders yet</p>
                ) : (
                  orders.slice(0, 5).map((order) => (
                    <div key={order.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-gray-900">
                              {order.user?.name || 'Unknown User'}
                            </p>
                            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRoleBadgeStyle(order.user?.role || 'student')}`}>
                              {getRoleText(order.user?.role || 'student')}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">Order: {order.id.slice(0, 8)} • ৳{order.totalAmount}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {order.items?.length || 0} items • {order.user?.university || 'N/A'}
                          </p>
                        </div>
                        <div className="text-right">
                          {getStatusBadge(order.status)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Event Bookings */}
          <Card className="border-gray-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Event Bookings (Students & Faculty)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {loading ? (
                  <p className="text-sm text-gray-500">Loading...</p>
                ) : eventOrders.length === 0 ? (
                  <p className="text-sm text-gray-500">No event bookings</p>
                ) : (
                  eventOrders.slice(0, 5).map((event) => (
                    <div key={event.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-gray-900">{event.eventName}</p>
                            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRoleBadgeStyle(event.user?.role || 'student')}`}>
                              {getRoleText(event.user?.role || 'student')}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">
                            By: {event.user?.name || 'Unknown User'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            📅 {new Date(event.eventDate).toLocaleDateString()} • 👥 {event.totalQuantity} guests • ৳{event.totalAmount}
                          </p>
                        </div>
                        <div className="text-right">
                          {getStatusBadge(event.status)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Faculty Reservations */}
          <Card className="border-gray-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Faculty Reservations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {loading ? (
                  <p className="text-sm text-gray-500">Loading...</p>
                ) : facultyReservations.length === 0 ? (
                  <p className="text-sm text-gray-500">No faculty reservations</p>
                ) : (
                  facultyReservations.slice(0, 5).map((reservation) => {
                    const reservationUser =
                      reservation.user && typeof reservation.user !== 'string' ? reservation.user : null;
                    return (
                      <div
                        key={reservation.id}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900">
                              {reservationUser?.name || 'Faculty User'}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              Zone: {reservation.diningZone} • Seats: {reservation.seatsReserved}
                            </p>
                            <p className="text-xs text-gray-500 mt-1 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(reservation.reservedDate).toLocaleDateString()} • {reservation.timeSlot.start} -{' '}
                              {reservation.timeSlot.end}
                            </p>
                          </div>
                          <div className="text-right">
                            {getStatusBadge(reservation.status)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
