import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, CheckCircle, Clock } from 'lucide-react';
import { adminApi, ApiOrder, orderApi } from '@/lib/api';
import DeleteOldAction from '@/components/common/DeleteOldAction';

const AdminPayments = () => {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPayment, setFilterPayment] = useState<string>('all');
  const [isDeletingOldPayments, setIsDeletingOldPayments] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedPaymentIds, setSelectedPaymentIds] = useState<string[]>([]);

  const fetchPayments = async () => {
    try {
      const response = await orderApi.listAdmin();
      setOrders(response.orders);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  useEffect(() => {
    let filtered = orders;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.id.toLowerCase().includes(lower) ||
          (order.user?.name || '').toLowerCase().includes(lower) ||
          order.totalAmount.toString().includes(lower)
      );
    }

    if (filterPayment !== 'all') {
      filtered = filtered.filter((order) => order.paymentStatus === filterPayment);
    }

    setFilteredOrders(filtered);
  }, [orders, searchTerm, filterPayment]);

  const markAsPaid = async (orderId: string) => {
    try {
      const response = await orderApi.update(orderId, { paymentStatus: 'paid' });
      setOrders((prev) => prev.map((order) => (order.id === orderId ? response.order : order)));
      toast.success('Payment marked as completed');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update payment');
    }
  };

  const totalRevenue = orders
    .filter((order) => order.paymentStatus === 'paid')
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const pendingPayments = orders
    .filter((order) => order.paymentStatus === 'pending')
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const handleDeleteVeryOldPayments = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldPayments(true);
    try {
      const response = await adminApi.cleanupOldRecords({ targets: ['payments'] });
      await fetchPayments();
      toast.success(response.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete old payments');
    } finally {
      setIsDeletingOldPayments(false);
    }
  };

  const handleDeleteSelectedPayments = async () => {
    if (selectedPaymentIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedPaymentIds.length} selected transaction(s)?`)) return;

    setIsDeletingOldPayments(true);
    try {
      await Promise.all(selectedPaymentIds.map((id) => orderApi.adminDelete(id)));
      setOrders((prev) => prev.filter((o) => !selectedPaymentIds.includes(o.id)));
      toast.success(`Deleted ${selectedPaymentIds.length} transaction(s).`);
      setSelectedPaymentIds([]);
      setIsSelectionMode(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete selected transactions');
    } finally {
      setIsDeletingOldPayments(false);
    }
  };

  const togglePaymentSelection = (id: string) => {
    setSelectedPaymentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Payment Management</h1>
          <div className="sm:text-right">
            <p className="text-gray-600 mt-1">Track and manage all transactions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
              <p className="text-3xl font-bold text-navy">৳{totalRevenue}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Pending Payments</p>
              <p className="text-3xl font-bold text-navy">৳{pendingPayments}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
              <p className="text-3xl font-bold text-gray-900">{orders.length}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search payments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filterPayment}
            onChange={(e) => setFilterPayment(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Payments</option>
            <option value="paid">Completed</option>
            <option value="pending">Pending</option>
          </select>
          <div className="text-right text-sm text-gray-600">
            {filteredOrders.length} transactions
          </div>
        </div>

        <Card className="border-gray-200">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Transactions</CardTitle>
              <DeleteOldAction
                className="border-navy/40 text-navy hover:bg-navy/10"
                loading={isDeletingOldPayments}
                buttonLabel="Delete"
                confirmLabel="Delete"
                onConfirm={handleDeleteVeryOldPayments}
                isSelectionMode={isSelectionMode}
                onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedPaymentIds([]); }}
                onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedPaymentIds([]); }}
                selectedIds={selectedPaymentIds}
                totalCount={filteredOrders.length}
                onSelectAll={() => setSelectedPaymentIds(filteredOrders.map((o) => o.id))}
                onDeselectAll={() => setSelectedPaymentIds([])}
                onConfirmSelected={handleDeleteSelectedPayments}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    {isSelectionMode && <th className="px-4 py-3 w-10" />}
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Transaction ID</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Student</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Method</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                    <th className="text-center px-4 py-3 font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-500">
                        Loading transactions...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-500">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                          isSelectionMode && selectedPaymentIds.includes(order.id) ? 'bg-navy/5' : ''
                        }`}
                      >
                        {isSelectionMode && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer"
                              checked={selectedPaymentIds.includes(order.id)}
                              onChange={() => togglePaymentSelection(order.id)}
                            />
                          </td>
                        )}
                        <td className="px-4 py-3 font-mono text-xs text-navy">{order.id.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-gray-700">
                          {order.user?.name || order.user?.email || 'Unknown user'}
                        </td>
                        <td className="px-4 py-3 font-semibold">৳{order.totalAmount}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                              order.paymentStatus === 'paid'
                                ? 'bg-success/10 text-success'
                                : 'bg-warning/10 text-warning'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                            {order.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {order.paymentMethod || 'Not specified'}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {order.paymentStatus !== 'paid' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => markAsPaid(order.id)}
                              className="text-xs"
                            >
                              Mark Paid
                            </Button>
                          )}
                          {order.paymentStatus === 'paid' && (
                            <span className="text-xs text-success font-semibold">✓ Completed</span>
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

export default AdminPayments;
