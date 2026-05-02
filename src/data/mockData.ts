import { FoodItem, University } from '@/types';

export const universities: { id: University; name: string; fullName: string }[] = [
  { id: 'BUET', name: 'BUET', fullName: 'Bangladesh University of Engineering and Technology' },
  { id: 'CUET', name: 'CUET', fullName: 'Chittagong University of Engineering and Technology' },
  { id: 'KUET', name: 'KUET', fullName: 'Khulna University of Engineering and Technology' },
  { id: 'RUET', name: 'RUET', fullName: 'Rajshahi University of Engineering and Technology' },
];

export const foodItems: FoodItem[] = [
  // Breakfast Items
  {
    id: 'b1',
    name: 'Paratha with Egg',
    description: 'Flaky layered paratha served with fried egg and vegetables',
    price: 45,
    mealType: 'breakfast',
    availability: 'enough',
  },
  {
    id: 'b2',
    name: 'Puri Bhaji',
    description: 'Deep-fried puffed bread with spiced potato curry',
    price: 35,
    mealType: 'breakfast',
    availability: 'limited',
  },
  {
    id: 'b3',
    name: 'Luchi with Halwa',
    description: 'Traditional Bengali breakfast with sweet semolina halwa',
    price: 40,
    mealType: 'breakfast',
    availability: 'enough',
  },
  {
    id: 'b4',
    name: 'Khichuri',
    description: 'Comforting rice and lentil dish with vegetables',
    price: 50,
    mealType: 'breakfast',
    availability: 'sold-out',
  },
  {
    id: 'b5',
    name: 'Omelet with Toast',
    description: 'Fluffy cheese omelet served with buttered toast',
    price: 55,
    mealType: 'breakfast',
    availability: 'enough',
  },
  {
    id: 'b6',
    name: 'Scrambled Eggs & Bacon',
    description: 'Creamy scrambled eggs with crispy bacon strips',
    price: 60,
    mealType: 'breakfast',
    availability: 'enough',
  },
  {
    id: 'b7',
    name: 'Cornflakes with Milk',
    description: 'Crunchy cornflakes with cold milk and fresh fruits',
    price: 30,
    mealType: 'breakfast',
    availability: 'limited',
  },
  {
    id: 'b8',
    name: 'Chola Bhatura',
    description: 'Chickpea curry with deep-fried fluffy bread',
    price: 50,
    mealType: 'breakfast',
    availability: 'enough',
  },

  // Lunch Items
  {
    id: 'l1',
    name: 'Rice with Fish Curry',
    description: 'Steamed rice with traditional Bengali fish curry',
    price: 80,
    mealType: 'lunch',
    availability: 'enough',
  },
  {
    id: 'l2',
    name: 'Chicken Biryani',
    description: 'Aromatic basmati rice with spiced chicken',
    price: 120,
    mealType: 'lunch',
    availability: 'limited',
  },
  {
    id: 'l3',
    name: 'Vegetable Thali',
    description: 'Complete meal with rice, dal, vegetables, and dessert',
    price: 65,
    mealType: 'lunch',
    availability: 'enough',
  },
  {
    id: 'l4',
    name: 'Beef Tehari',
    description: 'Flavorful rice dish cooked with tender beef',
    price: 100,
    mealType: 'lunch',
    availability: 'sold-out',
  },
  {
    id: 'l5',
    name: 'Mutton Kacchi',
    description: 'Tender mutton with basmati rice cooked in clay pot',
    price: 150,
    mealType: 'lunch',
    availability: 'enough',
  },
  {
    id: 'l6',
    name: 'Shrimp Pulao',
    description: 'Fragrant rice with fresh shrimp and spices',
    price: 110,
    mealType: 'lunch',
    availability: 'enough',
  },
  {
    id: 'l7',
    name: 'Mixed Vegetable Curry',
    description: 'Seasonal vegetables in aromatic curry sauce',
    price: 55,
    mealType: 'lunch',
    availability: 'limited',
  },
  {
    id: 'l8',
    name: 'Chicken Tikka Masala',
    description: 'Marinated chicken in creamy tomato sauce with rice',
    price: 115,
    mealType: 'lunch',
    availability: 'enough',
  },
  {
    id: 'l9',
    name: 'Lentil Soup with Naan',
    description: 'Hearty dal soup served with soft Indian bread',
    price: 60,
    mealType: 'lunch',
    availability: 'enough',
  },

  // Evening Items
  {
    id: 'e1',
    name: 'Singara & Samosa',
    description: 'Crispy fried pastries with spiced potato filling',
    price: 25,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e2',
    name: 'Fuchka',
    description: 'Crispy shells filled with tangy tamarind water',
    price: 30,
    mealType: 'evening',
    availability: 'limited',
  },
  {
    id: 'e3',
    name: 'Jhalmuri',
    description: 'Spicy puffed rice snack with vegetables',
    price: 20,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e4',
    name: 'Tea & Biscuits',
    description: 'Hot masala chai with assorted biscuits',
    price: 15,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e5',
    name: 'Pav Bhaji',
    description: 'Mixed vegetable curry served with buttered pav bread',
    price: 45,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e6',
    name: 'Aloo Parathas',
    description: 'Crispy potato-filled parathas with yogurt',
    price: 40,
    mealType: 'evening',
    availability: 'limited',
  },
  {
    id: 'e7',
    name: 'Pakora with Chutney',
    description: 'Vegetable fritters with spicy mint chutney',
    price: 35,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e8',
    name: 'Chowmein',
    description: 'Stir-fried noodles with vegetables and sauce',
    price: 50,
    mealType: 'evening',
    availability: 'enough',
  },
  {
    id: 'e9',
    name: 'Momos with Soup',
    description: 'Steamed dumplings served with hot broth',
    price: 55,
    mealType: 'evening',
    availability: 'limited',
  },
  {
    id: 'e10',
    name: 'Biryani Rolls',
    description: 'Spiced biryani rolled in flatbread with sauce',
    price: 60,
    mealType: 'evening',
    availability: 'enough',
  },
];

export const getActiveMealType = (): 'breakfast' | 'lunch' | 'evening' => {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return 'evening';
};

export const mealTimeRanges = {
  breakfast: '6:00 AM - 11:00 AM',
  lunch: '11:00 AM - 4:00 PM',
  evening: '4:00 PM - 9:00 PM',
};

// University-specific venue mapping
export const venueMapping: Record<string, { venue: string; supplier: string }> = {
  'BUET': { venue: 'TSC', supplier: 'TSC' },
  'KUET': { venue: 'TSC', supplier: 'TSC' },
  'RUET': { venue: 'TSC', supplier: 'TSC' },
  'CUET': { venue: 'DSW', supplier: 'TSC' },
};
