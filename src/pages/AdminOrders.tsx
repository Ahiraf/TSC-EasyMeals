import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, CheckCircle, Clock, XCircle } from 'lucide-react';
import { adminApi, ApiOrder, orderApi } from '@/lib/api';
import DeleteOldAction from '@/components/common/DeleteOldAction';

const AdminOrders = () => {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPayment, setFilterPayment] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [isDeletingOldOrders, setIsDeletingOldOrders] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);

  const getDisplayStatus = (status: ApiOrder['status']) => {
    if (status === 'confirmed') return 'accepted';
    if (status === 'cancelled') return 'rejected';
    return status;
  };

  const getRoleText = (role: string) => {
    return role === 'faculty' ? 'Faculty' : 'Student';
  };

  const getRoleBadgeStyle = (role: string) => {
    if (role === 'faculty') {
      return 'bg-navy/10 text-navy';
    }
    return 'bg-navy/5 text-navy';
  };

  const fetchOrders = async () => {
    try {
      const response = await orderApi.listAdmin();
      setOrders(response.orders);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    let filtered = orders;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.id.toLowerCase().includes(lower) ||
          (order.user?.name || '').toLowerCase().includes(lower) ||
          (order.user?.email || '').toLowerCase().includes(lower) ||
          order.totalAmount.toString().includes(lower)
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((order) => {
        if (filterStatus === 'rejected') {
          return order.status === 'cancelled';
        }
        if (filterStatus === 'accepted') {
          return order.status === 'confirmed';
        }
        return order.status === filterStatus;
      });
    }

    if (filterPayment !== 'all') {
      filtered = filtered.filter((order) => order.paymentStatus === filterPayment);
    }

    if (filterRole !== 'all') {
      filtered = filtered.filter((order) => (order.user?.role || 'student') === filterRole);
    }

    setFilteredOrders(filtered);
  }, [orders, searchTerm, filterStatus, filterPayment, filterRole]);

  const updateOrder = async (
    orderId: string,
    updates: Partial<Pick<ApiOrder, 'status' | 'paymentStatus'>>
  ) => {
    try {
      const response = await orderApi.update(orderId, updates);
      setOrders((prev) => prev.map((order) => (order.id === orderId ? response.order : order)));
      toast.success('Order updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update order');
    }
  };

  const rejectOrder = async (orderId: string) => {
    try {
      await updateOrder(orderId, { status: 'cancelled' });
      toast.success('Order rejected');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reject order');
    }
  };

  const getItemSummary = (order: ApiOrder) => {
    if (!order.items || order.items.length === 0) return 'No items';
    return order.items.map((item) => `${item.foodName} x${item.quantity}`).join(', ');
  };

  const studentOrders = orders.filter(o => (o.user?.role || 'student') === 'student').length;
  const facultyOrders = orders.filter(o => o.user?.role === 'faculty').length;

  const handleDeleteVeryOldOrders = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldOrders(true);
    try {
      const response = await adminApi.cleanupOldRecords({ targets: ['orders'] });
      await fetchOrders();
      toast.success(response.message);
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
      await Promise.all(selectedOrderIds.map((id) => orderApi.adminDelete(id)));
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
          <div className="sm:text-right">
            <p className="text-gray-600 mt-1">Manage and process all food orders from Students & Faculty</p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-sm text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
            </CardContent>
          </Card>
          <Card className="border-navy/20 bg-navy/5">
            <CardContent className="pt-6">
              <p className="text-sm text-navy">Student Orders</p>
              <p className="text-2xl font-bold text-navy">{studentOrders}</p>
            </CardContent>
          </Card>
          <Card className="border-navy/20 bg-navy/5">
            <CardContent className="pt-6">
              <p className="text-sm text-navy">Faculty Orders</p>
              <p className="text-2xl font-bold text-navy">{facultyOrders}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Users</option>
            <option value="student">Students Only</option>
            <option value="faculty">Faculty Only</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={filterPayment}
            onChange={(e) => setFilterPayment(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Unpaid</option>
          </select>
          <div className="text-right text-sm text-gray-600 pt-2">
            {filteredOrders.length} orders
          </div>
        </div>

        <Card className="border-gray-200">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Orders List (Students & Faculty)</CardTitle>
              <DeleteOldAction
                className="border-navy/40 text-navy hover:bg-navy/10"
                loading={isDeletingOldOrders}
                buttonLabel="Delete"
                confirmLabel="Delete"
                onConfirm={handleDeleteVeryOldOrders}
                isSelectionMode={isSelectionMode}
                onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedOrderIds([]); }}
                onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedOrderIds([]); }}
                selectedIds={selectedOrderIds}
                totalCount={filteredOrders.length}
                onSelectAll={() => setSelectedOrderIds(filteredOrders.map((o) => o.id))}
                onDeselectAll={() => setSelectedOrderIds([])}
                onConfirmSelected={handleDeleteSelectedOrders}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    {isSelectionMode && <th className="px-4 py-3 w-10" />}
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">User</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Role</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">ID</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Items</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Pickup Location</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Payment</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                    <th className="text-center px-4 py-3 font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-gray-500">
                        Loading orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-gray-500">
                        No orders found
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                          isSelectionMode && selectedOrderIds.includes(order.id) ? 'bg-navy/5' : ''
                        }`}
                      >
                        {isSelectionMode && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer"
                              checked={selectedOrderIds.includes(order.id)}
                              onChange={() => toggleOrderSelection(order.id)}
                            />
                          </td>
                        )}
                        <td className="px-4 py-3 text-gray-700 font-medium">
                          {order.user?.name || 'Unknown user'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRoleBadgeStyle(order.user?.role || 'student')}`}>
                            {getRoleText(order.user?.role || 'student')}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-navy">{order.id.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={getItemSummary(order)}>
                          {getItemSummary(order)}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{order.pickupLocation}</td>
                        <td className="px-4 py-3 font-semibold">৳{order.totalAmount}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                              getDisplayStatus(order.status) === 'completed'
                                ? 'bg-success/10 text-success'
                                : getDisplayStatus(order.status) === 'rejected'
                                ? 'bg-danger/10 text-danger'
                                : getDisplayStatus(order.status) === 'accepted'
                                ? 'bg-navy/10 text-navy'
                                : 'bg-navy/10 text-navy'
                            }`}
                          >
                            {getDisplayStatus(order.status) === 'completed' ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : getDisplayStatus(order.status) === 'rejected' ? (
                              <XCircle className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                            {getDisplayStatus(order.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-2">
                            <span
                              className={`px-3 py-1 rounded text-xs font-medium w-fit ${
                                order.paymentStatus === 'paid'
                                  ? 'bg-success/10 text-success'
                                  : 'bg-warning/10 text-warning'
                              }`}
                            >
                              {order.paymentStatus}
                            </span>
                            {order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs h-7"
                                onClick={() => updateOrder(order.id, { paymentStatus: 'paid' })}
                              >
                                Mark paid
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {getDisplayStatus(order.status) !== 'completed' &&
                            getDisplayStatus(order.status) !== 'rejected' &&
                            getDisplayStatus(order.status) !== 'accepted' && (
                            <div className="flex gap-2 justify-center">
                              {getDisplayStatus(order.status) === 'pending' && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateOrder(order.id, { status: 'confirmed' })}
                                    className="text-xs"
                                  >
                                    Accept
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => rejectOrder(order.id)}
                                    className="text-xs text-danger hover:bg-danger/10"
                                  >
                                    Reject
                                  </Button>
                                </>
                              )}
                            </div>
                          )}
                          {getDisplayStatus(order.status) === 'accepted' && (
                            <span className="text-xs text-success font-semibold">✓ Accepted</span>
                          )}
                          {getDisplayStatus(order.status) === 'completed' && (
                            <span className="text-xs text-success font-semibold">✓ Processed</span>
                          )}
                          {getDisplayStatus(order.status) === 'rejected' && (
                            <span className="text-xs text-danger font-semibold">✗ Rejected</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;
