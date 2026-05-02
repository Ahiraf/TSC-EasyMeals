import FoodItem from '../models/FoodItem.js';
import GalleryImage from '../models/GalleryImage.js';
import { connectDatabase } from '../config/db.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const defaultFoodItems = [
  // Breakfast Items - 10 total
  {
    name: 'Paratha with Egg',
    description: 'Flaky layered paratha served with fried egg and vegetables',
    price: 45,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 120,
  },
  {
    name: 'Puri Bhaji',
    description: 'Deep-fried puffed bread with spiced potato curry',
    price: 35,
    mealType: 'breakfast',
    availability: 'limited',
    stockQuantity: 20,
  },
  {
    name: 'Khichuri',
    description: 'Comforting rice and lentil dish with vegetables',
    price: 50,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 80,
  },
  {
    name: 'Naan with Dal',
    description: 'Soft tandoori naan bread served with creamy lentil curry',
    price: 40,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 100,
  },
  {
    name: 'Omelette with Toast',
    description: 'Fluffy omelette with buttered toast and fresh vegetables',
    price: 55,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 110,
  },
  {
    name: 'Semiya Payesh',
    description: 'Vermicelli pudding with milk, nuts, and cardamom',
    price: 30,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 95,
  },
  {
    name: 'Luchi & Aloo Curry',
    description: 'Crispy deep-fried bread with spiced potato gravy',
    price: 38,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 85,
  },
  {
    name: 'Scrambled Eggs & Bacon',
    description: 'Creamy scrambled eggs with crispy bacon strips',
    price: 60,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 75,
  },
  {
    name: 'Cornflakes with Milk',
    description: 'Crunchy cornflakes with cold milk and fresh fruits',
    price: 30,
    mealType: 'breakfast',
    availability: 'limited',
    stockQuantity: 60,
  },
  {
    name: 'Chola Bhatura',
    description: 'Chickpea curry with deep-fried fluffy bread',
    price: 50,
    mealType: 'breakfast',
    availability: 'enough',
    stockQuantity: 70,
  },

  // Lunch Items - 11 total
  {
    name: 'Rice with Fish Curry',
    description: 'Steamed rice with traditional Bengali fish curry',
    price: 80,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 100,
  },
  {
    name: 'Chicken Biryani',
    description: 'Aromatic basmati rice with spiced chicken',
    price: 120,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 60,
  },
  {
    name: 'Vegetable Thali',
    description: 'Complete meal with rice, dal, vegetables, and dessert',
    price: 65,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 90,
  },
  {
    name: 'Mutton Curry with Rice',
    description: 'Tender mutton in aromatic spiced gravy served with basmati rice',
    price: 110,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 70,
  },
  {
    name: 'Prawn Pulao',
    description: 'Fragrant rice cooked with fresh prawns and aromatic spices',
    price: 130,
    mealType: 'lunch',
    availability: 'limited',
    stockQuantity: 40,
  },
  {
    name: 'Mixed Vegetable Curry',
    description: 'Assorted vegetables in mild coconut and spice based curry',
    price: 55,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 120,
  },
  {
    name: 'Chicken Tikka Masala',
    description: 'Grilled chicken pieces in creamy tomato and cream sauce',
    price: 95,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 80,
  },
  {
    name: 'Beef Curry with Roti',
    description: 'Slow-cooked beef in traditional Bengali spice blend with fresh roti',
    price: 100,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 75,
  },
  {
    name: 'Dal Rice',
    description: 'Creamy lentil curry with fluffy steamed rice and seasonal vegetables',
    price: 45,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 140,
  },
  {
    name: 'Mutton Kacchi',
    description: 'Tender mutton with basmati rice cooked in clay pot',
    price: 150,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 50,
  },
  {
    name: 'Shrimp Pulao',
    description: 'Fragrant rice with fresh shrimp and spices',
    price: 110,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 65,
  },
  {
    name: 'Lentil Soup with Naan',
    description: 'Hearty dal soup served with soft Indian bread',
    price: 60,
    mealType: 'lunch',
    availability: 'enough',
    stockQuantity: 85,
  },

  // Evening/Dinner Items - 16 total
  {
    name: 'Singara & Samosa',
    description: 'Crispy fried pastries with spiced potato filling',
    price: 25,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 150,
  },
  {
    name: 'Fuchka',
    description: 'Crispy shells filled with tangy tamarind water',
    price: 30,
    mealType: 'evening',
    availability: 'limited',
    stockQuantity: 15,
  },
  {
    name: 'Tea & Biscuits',
    description: 'Hot masala chai with assorted biscuits',
    price: 15,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 200,
  },
  {
    name: 'Pakora Mix',
    description: 'Assorted vegetable fritters with mint and tamarind chutney',
    price: 35,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 100,
  },
  {
    name: 'Pani Puri',
    description: 'Hollow puris with spiced chickpeas, potatoes, and flavored water',
    price: 28,
    mealType: 'evening',
    availability: 'limited',
    stockQuantity: 50,
  },
  {
    name: 'Jhal Muri',
    description: 'Puffed rice snack with spices, mustard oil, and peanuts',
    price: 20,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 180,
  },
  {
    name: 'Egg Roll',
    description: 'Crispy paratha roll with scrambled egg, onions, and spices',
    price: 40,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 75,
  },
  {
    name: 'Momo & Chutney',
    description: 'Steamed momos with spicy and sweet chutneys',
    price: 45,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 90,
  },
  {
    name: 'Masala Dosa',
    description: 'Crispy rice and lentil crepe with spiced potato filling',
    price: 50,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 80,
  },
  {
    name: 'Shrikhand & Puri',
    description: 'Traditional sweet yogurt dessert with fried bread',
    price: 35,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 120,
  },
  {
    name: 'Pav Bhaji',
    description: 'Mixed vegetable curry served with buttered pav bread',
    price: 45,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 95,
  },
  {
    name: 'Aloo Parathas',
    description: 'Crispy potato-filled parathas with yogurt',
    price: 40,
    mealType: 'evening',
    availability: 'limited',
    stockQuantity: 65,
  },
  {
    name: 'Pakora with Chutney',
    description: 'Vegetable fritters with spicy mint chutney',
    price: 35,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 110,
  },
  {
    name: 'Chowmein',
    description: 'Stir-fried noodles with vegetables and sauce',
    price: 50,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 85,
  },
  {
    name: 'Momos with Soup',
    description: 'Steamed dumplings served with hot broth',
    price: 55,
    mealType: 'evening',
    availability: 'limited',
    stockQuantity: 70,
  },
  {
    name: 'Biryani Rolls',
    description: 'Spiced biryani rolled in flatbread with sauce',
    price: 60,
    mealType: 'evening',
    availability: 'enough',
    stockQuantity: 80,
  },
];

const resetDatabase = async () => {
  try {
    await connectDatabase();
    
    // Delete all existing food items
    const deletedCount = await FoodItem.deleteMany({});
    console.log(`Deleted ${deletedCount.deletedCount} food items`);
    
    // Insert new food items
    const inserted = await FoodItem.insertMany(defaultFoodItems);
    console.log(`Successfully inserted ${inserted.length} new food items!`);
    
    console.log('\nBreakfast items: 10');
    console.log('Lunch items: 11');
    console.log('Evening items: 16');
    console.log('Total items: 37');
    
    process.exit(0);
  } catch (error) {
    console.error('Failed to reset database:', error);
    process.exit(1);
  }
};

resetDatabase();
