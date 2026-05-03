import express from 'express';
import SSLCommerzPayment from 'sslcommerz-lts';
import Order from '../models/Order.js';
import BulkOrder from '../models/BulkOrder.js';
import EventOrder from '../models/EventOrder.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Read environment variables dynamically
const getConfig = () => {
  const STORE_ID = process.env.SSLCOMMERZ_STORE_ID || process.env.STORE_ID || '';
  const STORE_PASSWORD = process.env.SSLCOMMERZ_STORE_PASSWORD || process.env.STORE_PASS || '';
  const IS_LIVE = String(process.env.SSLCOMMERZ_IS_LIVE || 'false').toLowerCase() === 'true';
  const FRONTEND_URL = (process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:8080')
    .split(',')[0]
    .trim();

  return { STORE_ID, STORE_PASSWORD, IS_LIVE, FRONTEND_URL };
};

console.log('🛍️ Payment Routes Initialized');

const VALID_SUCCESS_STATUSES = new Set(['VALID', 'VALIDATED']);

const ensureGatewayConfigured = () => {
  const { STORE_ID, STORE_PASSWORD } = getConfig();
  
  if (!STORE_ID || !STORE_PASSWORD) {
    console.error('❌ SSL Commerz Configuration Error:');
    console.error('   STORE_ID:', STORE_ID || 'NOT SET');
    console.error('   STORE_PASSWORD:', STORE_PASSWORD || 'NOT SET');
    throw new Error(
      'SSLCommerz is not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD in .env file.'
    );
  }
};

const getGatewayClient = () => {
  ensureGatewayConfigured();
  const { STORE_ID, STORE_PASSWORD, IS_LIVE } = getConfig();
  console.log('🔐 Creating SSL Commerz Gateway Client:');
  console.log('   Store ID:', STORE_ID);
  console.log('   Live Mode:', IS_LIVE);
  return new SSLCommerzPayment(STORE_ID, STORE_PASSWORD, IS_LIVE);
};

const getOrderModelByType = (orderType) => {
  if (orderType === 'regular') return Order;
  if (orderType === 'bulk') return BulkOrder;
  if (orderType === 'event') return EventOrder;
  return null;
};

const getOrderLabel = (orderType) => {
  if (orderType === 'regular') return 'Meal Order';
  if (orderType === 'bulk') return 'Bulk Order';
  if (orderType === 'event') return 'Event Catering Order';
  return 'Order';
};

const getBackendBaseUrl = (req) => {
  // For Vercel deployment, construct the URL from the request
  let backendUrl = process.env.BACKEND_URL?.trim();
  
  if (!backendUrl) {
    // Auto-detect the backend URL from the request
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || req.get('host');
    backendUrl = `${protocol}://${host}`;
  }
  
  // Ensure the URL doesn't end with a slash
  backendUrl = backendUrl.replace(/\/+$/, '');
  
  console.log('🌐 Backend Base URL:', backendUrl);
  return backendUrl;
};

const getRedirectUrl = (status, message = '', userRole = 'student') => {
  const { FRONTEND_URL } = getConfig();
  // Redirect to appropriate page based on user role
  const path = '/orders';
  const target = new URL(path, FRONTEND_URL || 'http://localhost:8080');
  target.searchParams.set('bkash', status);
  if (message) {
    target.searchParams.set('message', message);
  }
  return target.toString();
};

const getValue = (req, key) => {
  const bodyValue = req.body?.[key];
  if (bodyValue !== undefined && bodyValue !== null && `${bodyValue}` !== '') {
    return `${bodyValue}`;
  }

  const queryValue = req.query?.[key];
  if (queryValue !== undefined && queryValue !== null && `${queryValue}` !== '') {
    return `${queryValue}`;
  }

  return '';
};

const normalizePhone = (value) => {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  if (!digits) return '01711111111';
  if (digits.length === 11 && digits.startsWith('01')) return digits;
  if (digits.length > 11) return digits.slice(-11);
  return digits;
};

const buildTranId = (orderType, orderId) => {
  const shortOrderId = String(orderId).slice(-10);
  return `${orderType}_${shortOrderId}_${Date.now()}`;
};

const isOrderPayable = (order) => {
  const status = String(order.status || '').toLowerCase();

  if (String(order.paymentStatus || '').toLowerCase() === 'paid') {
    return { ok: false, message: 'Order is already paid.' };
  }

  if (status === 'cancelled' || status === 'rejected') {
    return { ok: false, message: 'Cancelled/rejected orders cannot be paid.' };
  }

  if (status && status !== 'pending') {
    return { ok: false, message: 'Only pending orders can be paid.' };
  }

  return { ok: true };
};

const findOrderByPaymentId = async (paymentId) => {
  const [regularOrder, bulkOrder, eventOrder] = await Promise.all([
    Order.findOne({ bkashPaymentID: paymentId }).populate('user'),
    BulkOrder.findOne({ bkashPaymentID: paymentId }).populate('user'),
    EventOrder.findOne({ bkashPaymentID: paymentId }).populate('user'),
  ]);

  if (regularOrder) return { orderType: 'regular', order: regularOrder };
  if (bulkOrder) return { orderType: 'bulk', order: bulkOrder };
  if (eventOrder) return { orderType: 'event', order: eventOrder };
  return null;
};

const applyPaymentState = async ({ order, status, transactionId = '' }) => {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'success') {
    order.paymentStatus = 'paid';
    order.bkashPaymentStatus = 'success';
    order.bkashTransactionID = transactionId || order.bkashTransactionID || '';
  } else if (normalized === 'cancelled') {
    order.paymentStatus = 'pending';
    order.bkashPaymentStatus = 'cancelled';
  } else if (normalized === 'created') {
    order.paymentStatus = 'pending';
    order.bkashPaymentStatus = 'created';
  } else {
    order.paymentStatus = 'pending';
    order.bkashPaymentStatus = 'failed';
  }

  await order.save();
};

router.post('/bkash/create', authenticate, async (req, res) => {
  try {
    const { orderType, orderId, payerReference } = req.body;

    console.log('\n📝 Payment Request Received:');
    console.log('   Order Type:', orderType);
    console.log('   Order ID:', orderId);

    if (!orderType || !orderId) {
      return res.status(400).json({ message: 'orderType and orderId are required.' });
    }

    const OrderModel = getOrderModelByType(orderType);
    if (!OrderModel) {
      return res.status(400).json({ message: 'Invalid orderType. Use regular, bulk, or event.' });
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.user?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to pay this order.' });
    }

    const payable = isOrderPayable(order);
    if (!payable.ok) {
      return res.status(400).json({ message: payable.message });
    }

    const tranId = buildTranId(orderType, order.id);
    const backendBase = getBackendBaseUrl(req);
    const customerName = req.user?.name || 'EasyMeals Customer';
    const customerEmail = req.user?.email || 'customer@example.com';
    const customerPhone = normalizePhone(payerReference || req.user?.phone || req.user?.mobile);

    const sslData = {
      total_amount: Number(order.totalAmount),
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${backendBase}/api/payments/sslcommerz/success`,
      fail_url: `${backendBase}/api/payments/sslcommerz/fail`,
      cancel_url: `${backendBase}/api/payments/sslcommerz/cancel`,
      ipn_url: `${backendBase}/api/payments/sslcommerz/ipn`,
      shipping_method: 'NO',
      product_name: getOrderLabel(orderType),
      product_category: 'Food',
      product_profile: 'general',
      cus_name: customerName,
      cus_email: customerEmail,
      cus_add1: req.user?.university || 'Dhaka',
      cus_add2: 'Bangladesh',
      cus_city: 'Dhaka',
      cus_state: 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: customerPhone,
      cus_fax: customerPhone,
      ship_name: customerName,
      ship_add1: req.user?.university || 'Dhaka',
      ship_add2: 'Bangladesh',
      ship_city: 'Dhaka',
      ship_state: 'Dhaka',
      ship_postcode: '1000',
      ship_country: 'Bangladesh',
    };

    console.log('\n💰 SSL Commerz Request Data:');
    console.log('   Amount:', sslData.total_amount);
    console.log('   Transaction ID:', tranId);
    console.log('   Success URL:', sslData.success_url);
    console.log('   Customer:', customerName);

    const sslcz = getGatewayClient();
    
    console.log('\n🔄 Calling SSL Commerz init()...');
    const apiResponse = await sslcz.init(sslData);
    
    console.log('✅ SSL Commerz Response:', JSON.stringify(apiResponse, null, 2));
    
    const gatewayPageURL = apiResponse?.GatewayPageURL;

    if (!gatewayPageURL) {
      console.error('❌ No GatewayPageURL in response:');
      console.error('   Full Response:', apiResponse);
      throw new Error(`SSLCommerz API error. Response: ${JSON.stringify(apiResponse)}`);
    }

    console.log('✅ Gateway URL Generated:', gatewayPageURL);

    order.paymentMethod = 'bkash';
    order.bkashPaymentID = tranId;
    order.bkashTransactionID = '';
    order.bkashPaymentStatus = 'created';
    order.paymentStatus = 'pending';
    await order.save();

    console.log('✅ Payment initialization successful\n');

    return res.json({
      paymentID: tranId,
      bkashURL: gatewayPageURL,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to initialize payment.';
    console.error('\n❌ SSLCommerz init error:', message);
    console.error('   Full Error:', error);
    return res.status(500).json({ message });
  }
});

router.all('/sslcommerz/success', async (req, res) => {
  console.log('--- SSLCommerz Success Callback Payload ---');
  console.log('Request Body:', req.body);
  console.log('Request Query:', req.query);

  const tranId = getValue(req, 'tran_id');
  const valId = getValue(req, 'val_id');

  console.log('Extracted tran_id:', tranId);
  console.log('Extracted val_id:', valId);

  if (!tranId) {
    return res.redirect(getRedirectUrl('failed', 'Missing transaction ID from SSLCommerz callback.', 'student'));
  }

  const found = await findOrderByPaymentId(tranId);
  if (!found) {
    return res.redirect(getRedirectUrl('failed', 'Order not found for this payment callback.', 'student'));
  }

  const userRole = found.order.user?.role || 'student';

  try {
    const isLive = String(process.env.SSLCOMMERZ_IS_LIVE).toLowerCase() === 'true';

    // In Sandbox mode, if we have a tran_id, treat it as success for testing
    if (!isLive) {
      console.log('🧪 Sandbox Mode Detected - Bypassing validation for testing');
      const bankTranId = valId || tranId || 'SSLCZ_TEST_123';
      await applyPaymentState({ order: found.order, status: 'success', transactionId: bankTranId });
      return res.redirect(getRedirectUrl('success', 'Payment completed successfully.', userRole));
    }

    // Live mode validation
    if (!valId) {
      await applyPaymentState({ order: found.order, status: 'failed' });
      return res.redirect(getRedirectUrl('failed', 'Missing validation ID from SSLCommerz callback.', userRole));
    }

    const sslcz = getGatewayClient();
    const validation = await sslcz.validate({ val_id: valId });
    const status = String(validation?.status || '').toUpperCase();

    if (!VALID_SUCCESS_STATUSES.has(status)) {
      await applyPaymentState({ order: found.order, status: 'failed' });
      return res.redirect(getRedirectUrl('failed', 'Payment validation failed at SSLCommerz.', userRole));
    }

    const bankTranId = String(validation?.bank_tran_id || validation?.tran_id || valId || tranId);
    await applyPaymentState({ order: found.order, status: 'success', transactionId: bankTranId });

    return res.redirect(getRedirectUrl('success', 'Payment completed successfully.', userRole));
  } catch (error) {
    console.error('SSLCommerz success callback error:', error);
    await applyPaymentState({ order: found.order, status: 'failed' });
    return res.redirect(getRedirectUrl('failed', 'Payment verification failed.', userRole));
  }
});

router.all('/sslcommerz/fail', async (req, res) => {
  const tranId = getValue(req, 'tran_id');
  const reason = getValue(req, 'failedreason') || getValue(req, 'error') || 'Payment failed.';

  let userRole = 'student';
  if (tranId) {
    const found = await findOrderByPaymentId(tranId);
    if (found) {
      await applyPaymentState({ order: found.order, status: 'failed' });
      userRole = found.order.user?.role || 'student';
    }
  }

  return res.redirect(getRedirectUrl('failed', reason, userRole));
});

router.all('/sslcommerz/cancel', async (req, res) => {
  const tranId = getValue(req, 'tran_id');

  let userRole = 'student';
  if (tranId) {
    const found = await findOrderByPaymentId(tranId);
    if (found) {
      await applyPaymentState({ order: found.order, status: 'cancelled' });
      userRole = found.order.user?.role || 'student';
    }
  }

  return res.redirect(getRedirectUrl('cancelled', 'Payment was cancelled.', userRole));
});

router.all('/sslcommerz/ipn', async (req, res) => {
  try {
    const tranId = getValue(req, 'tran_id');
    if (!tranId) {
      return res.status(400).json({ message: 'Missing tran_id in IPN payload.' });
    }

    const found = await findOrderByPaymentId(tranId);
    if (!found) {
      return res.status(404).json({ message: 'Order not found for IPN callback.' });
    }

    const status = String(getValue(req, 'status') || '').toUpperCase();

    if (VALID_SUCCESS_STATUSES.has(status) || status === 'SUCCESS') {
      const bankTranId = getValue(req, 'bank_tran_id') || getValue(req, 'val_id') || tranId;
      await applyPaymentState({ order: found.order, status: 'success', transactionId: bankTranId });
    } else if (status.includes('CANCEL')) {
      await applyPaymentState({ order: found.order, status: 'cancelled' });
    } else if (status) {
      await applyPaymentState({ order: found.order, status: 'failed' });
    }

    return res.json({ received: true });
  } catch (error) {
    console.error('SSLCommerz IPN error:', error);
    return res.status(500).json({ message: 'Failed to process IPN callback.' });
  }
});

router.get('/bkash/query/:paymentId', authenticate, async (req, res) => {
  try {
    const paymentId = req.params.paymentId;

    const found = await findOrderByPaymentId(paymentId);
    if (!found) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    if (found.order.user?.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to query this payment.' });
    }

    const sslcz = getGatewayClient();
    const payment = await sslcz.transactionQueryByTransactionId({ tran_id: paymentId });

    return res.json({ payment });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to query payment.';
    console.error('SSLCommerz query error:', error);
    return res.status(500).json({ message });
  }
});

export default router;
