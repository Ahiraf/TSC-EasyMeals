import express from 'express';
import FoodItem from '../models/FoodItem.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { mealType, search } = req.query;
    const query = {};

    if (mealType) {
      query.mealType = mealType;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await FoodItem.find(query).sort({ mealType: 1, name: 1 });
    return res.json({ items });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load food items.' });
  }
});

router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      description = '',
      price,
      mealType,
      availability = 'enough',
      stockQuantity = 100,
      imageUrl = '',
    } = req.body;

    if (!name || price === undefined || !mealType) {
      return res.status(400).json({ message: 'Name, price, and meal type are required.' });
    }

    const item = await FoodItem.create({
      name,
      description,
      price: Number(price),
      mealType,
      availability,
      stockQuantity: Number(stockQuantity),
      imageUrl,
    });

    return res.status(201).json({ item });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create food item.' });
  }
});

const updateFoodItem = async (req, res) => {
  try {
    const updates = {};
    const allowedFields = ['name', 'description', 'price', 'mealType', 'availability', 'stockQuantity', 'imageUrl'];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = key === 'price' || key === 'stockQuantity' ? Number(req.body[key]) : req.body[key];
      }
    }

    const item = await FoodItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!item) {
      return res.status(404).json({ message: 'Food item not found.' });
    }

    return res.json({ item });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update food item.' });
  }
};

router.put('/:id', authenticate, requireAdmin, updateFoodItem);
router.patch('/:id', authenticate, requireAdmin, updateFoodItem);

router.patch('/:id/availability', authenticate, requireAdmin, async (req, res) => {
  try {
    const { availability } = req.body;
    if (!availability) {
      return res.status(400).json({ message: 'Availability is required.' });
    }

    const item = await FoodItem.findByIdAndUpdate(
      req.params.id,
      { availability },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ message: 'Food item not found.' });
    }

    return res.json({ item });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update availability.' });
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const item = await FoodItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Food item not found.' });
    }
    return res.json({ message: 'Food item deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete food item.' });
  }
});

export default router;
