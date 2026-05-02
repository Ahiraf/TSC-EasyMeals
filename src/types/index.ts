export type University = 'BUET' | 'CUET' | 'KUET' | 'RUET';

export type MealType = 'breakfast' | 'lunch' | 'evening';

export type AvailabilityStatus = 'enough' | 'limited' | 'sold-out';

export type PaymentMethod = 'bkash' | 'nagad' | 'cash';

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  mealType: MealType;
  availability: AvailabilityStatus;
}

export interface Reservation {
  id: string;
  items: FoodItem[];
  totalAmount: number;
  pickupLocation: string;
  pickupTime: string;
  expiresAt: Date;
  status: 'pending' | 'confirmed' | 'expired' | 'completed';
  paymentMethod?: PaymentMethod;
}

export interface User {
  id: string;
  name: string;
  email: string;
  university: University;
  role: 'student' | 'faculty' | 'admin';
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  foodId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface EventOrder {
  id: string;
  eventName: string;
  date: Date;
  venue: string;
  quantity: number;
  items: FoodItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'completed';
}
