import express from 'express';
import GalleryImage from '../models/GalleryImage.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { campus, category, search } = req.query;
    const query = {};

    if (campus) query.campus = campus;
    if (category) query.category = category;
    if (search) query.caption = { $regex: search, $options: 'i' };

    const images = await GalleryImage.find(query).sort({ date: -1, createdAt: -1 });
    return res.json({ images });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load gallery images.' });
  }
});

router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const {
      caption,
      url,
      category = 'events',
      campus = 'BUET',
      date = new Date().toISOString(),
      photographer = 'EasyMeals',
      tags = [],
    } = req.body;

    if (!caption || !url) {
      return res.status(400).json({ message: 'Caption and image URL are required.' });
    }

    const image = await GalleryImage.create({
      caption,
      url,
      category,
      campus,
      date,
      photographer,
      tags,
      createdBy: req.user.id,
    });

    return res.status(201).json({ image });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to upload gallery image.' });
  }
});

const updateGalleryImage = async (req, res) => {
  try {
    const { caption, category, campus, date, photographer, tags } = req.body;

    const update = {};
    if (typeof caption === 'string') update.caption = caption.trim();
    if (typeof category === 'string') update.category = category;
    if (typeof campus === 'string') update.campus = campus;
    if (typeof date === 'string') update.date = date;
    if (typeof photographer === 'string') update.photographer = photographer;
    if (Array.isArray(tags)) update.tags = tags;

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: 'No fields provided to update.' });
    }

    if ('caption' in update && !update.caption) {
      return res.status(400).json({ message: 'Caption cannot be empty.' });
    }

    const image = await GalleryImage.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    if (!image) {
      return res.status(404).json({ message: 'Gallery image not found.' });
    }

    return res.json({ image });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update gallery image.' });
  }
};

router.patch('/:id', authenticate, requireAdmin, updateGalleryImage);
router.put('/:id', authenticate, requireAdmin, updateGalleryImage);

router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const image = await GalleryImage.findByIdAndDelete(req.params.id);
    if (!image) {
      return res.status(404).json({ message: 'Gallery image not found.' });
    }
    return res.json({ message: 'Gallery image deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete gallery image.' });
  }
});

export default router;
