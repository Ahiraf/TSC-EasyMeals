import express from 'express';
import Order from '../models/Order.js';
import FoodItem from '../models/FoodItem.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const MAX_ITEMS_PER_ORDER = 5;
const ORDER_PAYMENT_WINDOW_MS = 60 * 60 * 1000;
const FACULTY_MEAL_DISCOUNT_PERCENTAGE = 5;
const FACULTY_UNIQUE_ITEMS_MINIMUM = 5;
const DEFAULT_OLD_DELETE_DAYS = 180;
const MIN_OLD_DELETE_DAYS = 30;

const getCleanupDays = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_OLD_DELETE_DAYS;
  return Math.max(MIN_OLD_DELETE_DAYS, Math.floor(parsed));
};

const getCleanupCutoffDate = (days) => {
  const now = Date.now();
  return new Date(now - days * 24 * 60 * 60 * 1000);
};

const computeAvailabilityFromStock = (stockQuantity) => {
  if (stockQuantity <= 0) return 'sold-out';
  if (stockQuantity <= 10) return 'limited';
  return 'enough';
};

const getExpiresAt = () => new Date(Date.now() + ORDER_PAYMENT_WINDOW_MS);

const releaseStockForOrder = async (order) => {
  if (order.stockReleased) return;

  const restocks = new Map();

  for (const item of order.items) {
    const foodId = item.food?.toString();
    if (!foodId) continue;
    restocks.set(foodId, (restocks.get(foodId) || 0) + item.quantity);
  }

  for (const [foodId, quantity] of restocks) {
    const food = await FoodItem.findById(foodId);
    if (!food) continue;

    const nextStock = food.stockQuantity + quantity;
    food.stockQuantity = nextStock;
    food.availability = computeAvailabilityFromStock(nextStock);
    await food.save();
  }

  order.stockReleased = true;
};

const expirePendingOrders = async () => {
  const now = new Date();
  const expiredOrders = await Order.find({
    status: 'pending',
    paymentStatus: 'pending',
    stockReleased: false,
    expiresAt: { $lte: now },
  });

  for (const order of expiredOrders) {
    await releaseStockForOrder(order);
    order.status = 'cancelled';
    await order.save();
  }
};

router.post('/', authenticate, async (req, res) => {
  try {
    await expirePendingOrders();

    const {
      items,
      pickupLocation = 'TSC Cafeteria',
      pickupTime = new Date().toISOString(),
      paymentMethod = 'bkash',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order items are required.' });
    }

    const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    if (totalQuantity > MAX_ITEMS_PER_ORDER) {
      return res.status(400).json({ message: `Maximum ${MAX_ITEMS_PER_ORDER} items are allowed per order.` });
    }

    const foodIds = items.map((item) => item.foodId);
    const foods = await FoodItem.find({ _id: { $in: foodIds } });
    const foodsMap = new Map(foods.map((food) => [food.id, food]));

    let totalAmount = 0;
    const normalizedItems = [];

    for (const item of items) {
      const food = foodsMap.get(item.foodId);
      const quantity = Number(item.quantity || 0);

      if (!food) {
        return res.status(400).json({ message: 'One or more selected food items are invalid.' });
      }

      if (!quantity || quantity < 1) {
        return res.status(400).json({ message: 'Invalid item quantity provided.' });
      }

      if (food.stockQuantity < quantity) {
        return res.status(400).json({ message: `${food.name} does not have enough stock.` });
      }

      totalAmount += food.price * quantity;
      normalizedItems.push({
        food: food._id,
        foodName: food.name,
        quantity,
        price: food.price,
      });
    }

    const uniqueFoodIds = new Set(normalizedItems.map((item) => item.food.toString()));
    const isFacultyMealDiscountEligible =
      req.user.role === 'faculty' && uniqueFoodIds.size >= FACULTY_UNIQUE_ITEMS_MINIMUM;
    const discountedTotalAmount = isFacultyMealDiscountEligible
      ? Math.round(totalAmount * (1 - FACULTY_MEAL_DISCOUNT_PERCENTAGE / 100))
      : totalAmount;

    const order = await Order.create({
      user: req.user.id,
      items: normalizedItems,
      totalAmount: discountedTotalAmount,
      status: 'pending',
      paymentStatus: 'pending',
      paymentMethod,
      pickupLocation,
      pickupTime,
      expiresAt: getExpiresAt(),
      stockReleased: false,
      university: req.user.university,
    });

    for (const item of normalizedItems) {
      const food = foodsMap.get(item.food.toString());
      const nextStock = food.stockQuantity - item.quantity;
      food.stockQuantity = nextStock;
      food.availability = computeAvailabilityFromStock(nextStock);
      await food.save();
    }

    return res.status(201).json({ order });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create order.' });
  }
});

router.post('/:id/pay', authenticate, async (req, res) => {
  try {
    await expirePendingOrders();

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.paymentStatus === 'paid') {
      return res.json({ order, message: 'Order is already paid.' });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({ message: 'This order is cancelled and cannot be paid.' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending orders can be paid.' });
    }

    if (order.expiresAt && order.expiresAt <= new Date()) {
      await releaseStockForOrder(order);
      order.status = 'cancelled';
      await order.save();
      return res
        .status(400)
        .json({ message: 'This order has expired after 1 hour and can no longer be paid.' });
    }

    if (req.body.paymentMethod) {
      order.paymentMethod = req.body.paymentMethod;
    }
    order.paymentStatus = 'paid';
    await order.save();

    return res.json({ order, message: 'Payment completed successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to complete payment.' });
  }
});

router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    await expirePendingOrders();

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.status === 'cancelled') {
      return res.json({ order, message: 'Order is already cancelled.' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending orders can be cancelled.' });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Paid orders cannot be cancelled from this screen.' });
    }

    await releaseStockForOrder(order);
    order.status = 'cancelled';
    await order.save();

    return res.json({ order, message: 'Order cancelled successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to cancel order.' });
  }
});

router.get('/my', authenticate, async (req, res) => {
  try {
    await expirePendingOrders();
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load your orders.' });
  }
});

router.delete('/my/cleanup-old', authenticate, async (req, res) => {
  try {
    await expirePendingOrders();

    const days = getCleanupDays(req.query.olderThanDays ?? req.body?.olderThanDays);
    const cutoffDate = getCleanupCutoffDate(days);

    const oldOrders = await Order.find({
      user: req.user.id,
      createdAt: { $lte: cutoffDate },
      status: { $in: ['confirmed', 'completed', 'cancelled'] },
    });

    for (const order of oldOrders) {
      if (!order.stockReleased) {
        await releaseStockForOrder(order);
      }
      await order.deleteOne();
    }

    return res.json({
      message: `Deleted ${oldOrders.length} old order(s).`,
      deletedCount: oldOrders.length,
      olderThanDays: days,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete old orders.' });
  }
});

router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    await expirePendingOrders();

    const { status, paymentStatus, search } = req.query;
    const query = {};

    query.status = status || { $ne: 'cancelled' };
    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    const orders = await Order.find(query)
      .populate('user', 'name email university role')
      .sort({ createdAt: -1 });

    const filteredOrders = search
      ? orders.filter((order) => {
          const term = search.toLowerCase();
          return (
            order.id.toLowerCase().includes(term) ||
            order.user?.name?.toLowerCase().includes(term) ||
            order.user?.email?.toLowerCase().includes(term) ||
            String(order.totalAmount).includes(term)
          );
        })
      : orders;

    return res.json({ orders: filteredOrders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

router.patch('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await expirePendingOrders();

    const order = await Order.findById(req.params.id).populate('user', 'name email university role');

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (req.body.status) order.status = req.body.status;
    if (req.body.paymentStatus) order.paymentStatus = req.body.paymentStatus;
    if (req.body.paymentMethod) order.paymentMethod = req.body.paymentMethod;

    if (order.status === 'cancelled') {
      await releaseStockForOrder(order);
    }

    await order.save();

    return res.json({ order });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update order.' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Allow admin or the order owner to delete
    const isOwner = order.user?.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this order.' });
    }

    if (!order.stockReleased) {
      await releaseStockForOrder(order);
    }

    await order.deleteOne();
    return res.json({ message: 'Order deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete order.' });
  }
});

export default router;
