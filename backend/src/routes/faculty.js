import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import FacultyReservation from '../models/FacultyReservation.js';
import FacultyFeedback from '../models/FacultyFeedback.js';
import FacultyBilling from '../models/FacultyBilling.js';
import Order from '../models/Order.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const FACULTY_ORDER_DISCOUNT_PERCENTAGE = 10;
const FACULTY_UNIQUE_ITEMS_MINIMUM = 5;

// Middleware to ensure faculty access
const facultyOnly = (req, res, next) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ message: 'This feature is only available for faculty members.' });
  }
  next();
};

// ===== 1. FACULTY VERIFICATION & BADGE =====
router.get('/me', authenticate, facultyOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isFacultyVerified: user.isFacultyVerified,
        facultyVerifiedAt: user.facultyVerifiedAt,
        department: user.department,
        university: user.university,
        preferredDiningZone: user.preferredDiningZone,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch faculty profile.' });
  }
});

// Update faculty preferences
router.put('/preferences', authenticate, facultyOnly, async (req, res) => {
  try {
    const { preferredDiningZone, preorderEnabled, feedbackPreference } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        preferredDiningZone: preferredDiningZone || undefined,
        preorderEnabled: preorderEnabled !== undefined ? preorderEnabled : undefined,
        feedbackPreference: feedbackPreference || undefined,
      },
      { new: true }
    );

    return res.json({
      message: 'Preferences updated successfully.',
      user: {
        preferredDiningZone: user.preferredDiningZone,
        preorderEnabled: user.preorderEnabled,
        feedbackPreference: user.feedbackPreference,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update preferences.' });
  }
});

// ===== 2. PRIORITY DINING ACCESS & TABLE RESERVATIONS =====
router.post('/reservations', authenticate, facultyOnly, async (req, res) => {
  try {
    const { diningZone, reservedDate, timeSlot, seatsReserved, notes, collaborativeTableOpen } = req.body;

    if (!diningZone || !reservedDate || !timeSlot) {
      return res.status(400).json({ message: 'Dining zone, date, and time slot are required.' });
    }

    const reservation = await FacultyReservation.create({
      user: req.user.id,
      diningZone,
      reservedDate: new Date(reservedDate),
      timeSlot,
      seatsReserved: seatsReserved || 1,
      notes,
      collaborativeTableOpen: collaborativeTableOpen || false,
      university: req.user.university,
    });

    return res.status(201).json({
      message: 'Table reserved successfully.',
      reservation,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create reservation.' });
  }
});

// Get faculty's reservations
router.get('/reservations', authenticate, facultyOnly, async (req, res) => {
  try {
    const reservations = await FacultyReservation.find({
      user: req.user.id,
      reservedDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }).sort({ reservedDate: 1 });

    return res.json({ reservations });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch reservations.' });
  }
});

// Cancel reservation
router.delete('/reservations/:id', authenticate, facultyOnly, async (req, res) => {
  try {
    const reservation = await FacultyReservation.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { status: 'cancelled' },
      { new: true }
    );

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    return res.json({
      message: 'Reservation cancelled successfully.',
      reservation,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to cancel reservation.' });
  }
});

// ===== 3. COLLABORATIVE TABLE FEATURE =====
router.post('/reservations/:id/open-for-collaboration', authenticate, facultyOnly, async (req, res) => {
  try {
    const reservation = await FacultyReservation.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { collaborativeTableOpen: true },
      { new: true }
    );

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    return res.json({
      message: 'Table opened for collaboration.',
      reservation,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to open table for collaboration.' });
  }
});

// Students request to join collaborative table
router.post('/reservations/:id/join-request', authenticate, async (req, res) => {
  try {
    const reservation = await FacultyReservation.findOne({
      _id: req.params.id,
      collaborativeTableOpen: true,
    });

    if (!reservation) {
      return res.status(404).json({ message: 'Collaborative table not found.' });
    }

    // Check if student already requested
    if (reservation.joinRequests.some(r => r.student.toString() === req.user.id)) {
      return res.status(400).json({ message: 'You already have a pending request.' });
    }

    reservation.joinRequests.push({
      student: req.user.id,
      status: 'pending',
    });

    await reservation.save();

    return res.status(201).json({
      message: 'Join request submitted.',
      reservation,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to submit join request.' });
  }
});

// Faculty approve/reject join requests
router.put('/reservations/:id/join-request/:studentId', authenticate, facultyOnly, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const reservation = await FacultyReservation.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      {
        $set: {
          'joinRequests.$[elem].status': status,
        },
      },
      {
        arrayFilters: [{ 'elem.student': mongoose.Types.ObjectId(req.params.studentId) }],
        new: true,
      }
    );

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    return res.json({
      message: `Join request ${status}.`,
      reservation,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to process join request.' });
  }
});

// ===== 4. PRIORITY FEEDBACK CHANNEL =====
router.post('/feedback', authenticate, facultyOnly, async (req, res) => {
  try {
    const { feedbackType, category, subject, description, isAnonymous } = req.body;

    if (!feedbackType || !category || !subject || !description) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const feedback = await FacultyFeedback.create({
      user: req.user.id,
      feedbackType,
      category,
      subject,
      description,
      isAnonymous: isAnonymous || false,
      priority: feedbackType === 'complaint' ? 'high' : 'medium',
      university: req.user.university,
    });

    return res.status(201).json({
      message: 'Feedback submitted successfully.',
      feedback,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to submit feedback.' });
  }
});

// Get faculty's feedback history
router.get('/feedback', authenticate, facultyOnly, async (req, res) => {
  try {
    const feedback = await FacultyFeedback.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.json({ feedback });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch feedback.' });
  }
});

// ===== 5. EXPENSE TRACKING & BILLING =====
router.get('/billing/current-month', authenticate, facultyOnly, async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const orders = await Order.find({
      user: req.user.id,
      createdAt: { $gte: monthStart, $lte: monthEnd },
      status: { $in: ['confirmed', 'completed'] },
      paymentStatus: 'paid',
    });

    const totalAmount = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const discountAmount =
      Math.round(
        orders.reduce((sum, order) => {
          const uniqueItemCount = new Set((order.items || []).map((item) => item.foodName)).size;
          if (uniqueItemCount < FACULTY_UNIQUE_ITEMS_MINIMUM) return sum;
          const grossOrderTotal = (order.items || []).reduce(
            (itemSum, item) => itemSum + item.price * item.quantity,
            0
          );
          return sum + Math.max(0, grossOrderTotal - order.totalAmount);
        }, 0) * 100
      ) / 100;
    const discountPercentage = FACULTY_ORDER_DISCOUNT_PERCENTAGE;
    const netAmount = totalAmount - discountAmount;

    return res.json({
      month: monthStart,
      orderCount: orders.length,
      totalAmount,
      discountPercentage,
      discountAmount,
      netAmount,
      orders: orders.map(o => ({
        id: o._id,
        totalAmount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt,
        items: o.items,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch billing information.' });
  }
});

// Get billing history
router.get('/billing/history', authenticate, facultyOnly, async (req, res) => {
  try {
    const billingRecords = await FacultyBilling.find({
      user: req.user.id,
    }).sort({ month: -1 });

    return res.json({ billingRecords });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch billing history.' });
  }
});

// ===== 6. RESPECT-BASED CONTROLS =====
router.post('/block-user/:userId', authenticate, facultyOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $addToSet: { blockList: req.params.userId } },
      { new: true }
    );

    return res.json({
      message: 'User blocked successfully.',
      blockListCount: user.blockList.length,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to block user.' });
  }
});

router.post('/unblock-user/:userId', authenticate, facultyOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $pull: { blockList: req.params.userId } },
      { new: true }
    );

    return res.json({
      message: 'User unblocked successfully.',
      blockListCount: user.blockList.length,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to unblock user.' });
  }
});

router.get('/blocked-users', authenticate, facultyOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('blockList', 'name email');
    return res.json({ blockedUsers: user.blockList });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch blocked users.' });
  }
});

router.post('/report-user/:userId', authenticate, facultyOnly, async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Reason is required.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $addToSet: { reportedUsers: req.params.userId } },
      { new: true }
    );

    return res.json({
      message: 'User reported successfully. Admin will review.',
      reportedCount: user.reportedUsers.length,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to report user.' });
  }
});

export default router;
