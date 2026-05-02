import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart3,
  Download,
  Calendar,
  TrendingDown,
  AlertCircle,
} from 'lucide-react';
import { facultyApi, ApiFacultyBilling } from '@/lib/api';
import { toast } from 'sonner';

const FacultyBilling = () => {
  const currentUser = getLocalUser();
  const [billing, setBilling] = useState<ApiFacultyBilling | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBilling();
  }, []);

  const loadBilling = async () => {
    try {
      const response = await facultyApi.getCurrentMonthBilling();
      setBilling(response);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load billing');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    if (!billing) return;

    // Create a simple PDF-like export (in production, use a library like jsPDF)
    const content = `
FACULTY DINING BILL
${new Date(billing.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}

Faculty: ${currentUser?.name}
Email: ${currentUser?.email}
University: ${currentUser?.university}

---

SUMMARY:
Total Orders: ${billing.orderCount}
Total Amount: ৳${billing.totalAmount.toFixed(2)}
Discount (${billing.discountPercentage}%): -৳${billing.discountAmount.toFixed(2)}
NET AMOUNT: ৳${billing.netAmount.toFixed(2)}

---

ORDER DETAILS:
${billing.orders
  .map(
    (order, idx) => `
${idx + 1}. ${new Date(order.createdAt!).toLocaleDateString()}
   Items: ${order.items?.map((i) => i.foodName).join(', ')}
   Amount: ৳${order.totalAmount}
`
  )
  .join('')}

---
Generated: ${new Date().toLocaleString()}
    `;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faculty-billing-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Bill downloaded successfully');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-navy mb-2">Dining Expense Tracker</h1>
              <p className="text-gray-600">Monthly billing summary and expense reports</p>
            </div>
            <Button
              onClick={generatePDF}
              disabled={!billing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Bill
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading billing information...</div>
          ) : billing ? (
            <>
              {/* Current Month Summary */}
              <Card className="mb-8 bg-gradient-to-br from-navy/5 to-navy/10 border-navy/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    {new Date(billing.month).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div>
                      <p className="text-sm text-navy font-medium">Total Orders</p>
                      <p className="text-3xl font-bold text-navy">{billing.orderCount}</p>
                    </div>
                    <div>
                      <p className="text-sm text-navy font-medium">Gross Amount</p>
                      <p className="text-3xl font-bold text-navy">৳{billing.totalAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-navy font-medium">Faculty Discount</p>
                      <p className="text-3xl font-bold text-green-700">-৳{billing.discountAmount.toFixed(2)}</p>
                      <p className="text-xs text-navy">{billing.discountPercentage}% off</p>
                    </div>
                    <div className="bg-white rounded-lg p-4">
                      <p className="text-sm text-navy font-medium">Net Amount</p>
                      <p className="text-3xl font-bold text-navy">৳{billing.netAmount.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Key Benefits */}
              <Card className="mb-8 bg-blue-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="w-5 h-5 text-blue-600" />
                    Your Savings This Month
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-700 mb-3">
                    Faculty discount applies at 10% when an order contains at least 5 unique food items.
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-blue-900">৳{billing.discountAmount.toFixed(2)}</span>
                    <span className="text-gray-600">saved this month</span>
                  </div>
                </CardContent>
              </Card>

              {/* Orders Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Details</CardTitle>
                </CardHeader>
                <CardContent>
                  {billing.orders.length === 0 ? (
                    <div className="text-center py-8 text-gray-600">
                      No orders this month
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {billing.orders.map((order, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900">
                              {new Date(order.createdAt!).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            <p className="text-sm text-gray-600">
                              {order.items?.map((i) => i.foodName).join(', ')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">৳{order.totalAmount}</p>
                            <Badge
                              className={`text-xs ${
                                order.status === 'completed'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-yellow-100 text-yellow-700'
                              }`}
                            >
                              {order.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Reimbursement Info */}
              <Card className="mt-8 bg-purple-50 border-purple-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-600" />
                    Reimbursement Support
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-700 mb-3">
                    Your monthly bills are now easily exportable for reimbursement claims with your department.
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      ✓ <span>Download PDF bills anytime</span>
                    </li>
                    <li className="flex items-center gap-2">
                      ✓ <span>Detailed itemized statements</span>
                    </li>
                    <li className="flex items-center gap-2">
                      ✓ <span>Automatic discount applied</span>
                    </li>
                    <li className="flex items-center gap-2">
                      ✓ <span>Digital records for compliance</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="text-center py-12">
              <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">Unable to load billing information</p>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default FacultyBilling;
