import { useEffect, useRef, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Search, Plus, Trash2, Pencil } from 'lucide-react';
import { ApiFoodItem, foodApi } from '@/lib/api';

type FoodFormData = {
  name: string;
  description: string;
  price: number;
  mealType: ApiFoodItem['mealType'];
  availability: ApiFoodItem['availability'];
  stockQuantity: number;
};

const DEFAULT_FORM_DATA: FoodFormData = {
  name: '',
  description: '',
  price: 0,
  mealType: 'lunch',
  availability: 'enough',
  stockQuantity: 100,
};

const toIdString = (value: unknown): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && '$oid' in (value as Record<string, unknown>)) {
    const maybeOid = (value as { $oid?: unknown }).$oid;
    return typeof maybeOid === 'string' ? maybeOid : '';
  }
  return '';
};

const resolveFoodId = (item: ApiFoodItem): string => {
  const fallbackId = (item as ApiFoodItem & { _id?: unknown })._id;
  return toIdString(item.id) || toIdString(fallbackId);
};

const normalizeFoodItem = (item: ApiFoodItem): ApiFoodItem => ({
  ...item,
  id: resolveFoodId(item),
});

const sortFoodsByCreatedAt = (items: ApiFoodItem[]) =>
  [...items].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return aTime - bTime;
  });

const AdminMenu = () => {
  const [foodItems, setFoodItems] = useState<ApiFoodItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<ApiFoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMealType, setFilterMealType] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FoodFormData>(DEFAULT_FORM_DATA);
  const formCardRef = useRef<HTMLDivElement | null>(null);

  const resetForm = () => {
    setFormData(DEFAULT_FORM_DATA);
    setEditingId(null);
  };

  const fetchFoodItems = async () => {
    try {
      const response = await foodApi.list();
      setFoodItems(sortFoodsByCreatedAt(response.items.map(normalizeFoodItem)));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load menu items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoodItems();
  }, []);

  useEffect(() => {
    let filtered = foodItems;

    if (searchTerm) {
      filtered = filtered.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterMealType !== 'all') {
      filtered = filtered.filter((item) => item.mealType === filterMealType);
    }

    setFilteredItems(filtered);
  }, [foodItems, searchTerm, filterMealType]);

  useEffect(() => {
    if (!showForm) return;
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [showForm, editingId]);

  const handleSaveFood = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || formData.price <= 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const isEditing = Boolean(editingId);
      if (editingId) {
        const response = await foodApi.update(editingId, formData);
        const updatedItem = normalizeFoodItem(response.item);
        setFoodItems((prev) =>
          sortFoodsByCreatedAt(
            prev.map((item) =>
              resolveFoodId(item) === resolveFoodId(updatedItem) ? updatedItem : item
            )
          )
        );
      } else {
        const response = await foodApi.create(formData);
        const createdItem = normalizeFoodItem(response.item);
        setFoodItems((prev) => sortFoodsByCreatedAt([...prev, createdItem]));
      }

      resetForm();
      setSearchTerm('');
      setFilterMealType('all');
      setShowForm(false);
      toast.success(isEditing ? 'Food item updated successfully' : 'Food item added successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save food item');
    }
  };

  const startEdit = (item: ApiFoodItem) => {
    const itemId = resolveFoodId(item);
    if (!itemId) {
      toast.error('This item cannot be edited because it has no ID');
      return;
    }

    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price,
      mealType: item.mealType,
      availability: item.availability,
      stockQuantity: item.stockQuantity,
    });
    setEditingId(itemId);
    setShowForm(true);
  };

  const deleteFood = async (foodId: string) => {
    if (!foodId) {
      toast.error('Cannot delete this item because it has no ID');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this item?')) return;

    try {
      await foodApi.remove(foodId);
      setFoodItems((prev) => prev.filter((item) => resolveFoodId(item) !== foodId));
      toast.success('Food item deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete food item');
    }
  };

  const updateAvailability = async (foodId: string, newAvailability: ApiFoodItem['availability']) => {
    if (!foodId) {
      toast.error('Cannot update availability because this item has no ID');
      return;
    }

    try {
      const response = await foodApi.updateAvailability(foodId, newAvailability);
      const updatedItem = normalizeFoodItem(response.item);
      setFoodItems((prev) =>
        sortFoodsByCreatedAt(
          prev.map((item) => (resolveFoodId(item) === foodId ? updatedItem : item))
        )
      );
      toast.success('Availability updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update availability');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Menu Management</h1>
            <p className="text-gray-600 mt-1">Add and manage food items</p>
          </div>
          <Button
            onClick={() => {
              if (showForm) {
                resetForm();
                setShowForm(false);
                return;
              }

              resetForm();
              setShowForm(true);
            }}
            className="bg-navy text-white hover:bg-navy/90 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Food Item
          </Button>
        </div>

        {showForm && (
          <Card ref={formCardRef} className="border-gray-200 bg-blue-50">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Food Item' : 'Add New Food Item'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveFood} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Food Name *</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Chicken Biryani"
                      required
                    />
                  </div>
                  <div>
                    <Label>Price (৳) *</Label>
                    <Input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                      placeholder="100"
                      required
                    />
                  </div>
                  <div>
                    <Label>Meal Type</Label>
                    <select
                      value={formData.mealType}
                      onChange={(e) => setFormData({ ...formData, mealType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="evening">Evening</option>
                    </select>
                  </div>
                  <div>
                    <Label>Availability</Label>
                    <select
                      value={formData.availability}
                      onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="enough">Enough</option>
                      <option value="limited">Limited</option>
                      <option value="sold-out">Sold Out</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <Label>Stock Quantity</Label>
                    <Input
                      type="number"
                      value={formData.stockQuantity}
                      onChange={(e) => setFormData({ ...formData, stockQuantity: Number(e.target.value) })}
                      placeholder="100"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Description</Label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Item description (optional)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="bg-navy text-white hover:bg-navy/90">
                    {editingId ? 'Save Changes' : 'Add Item'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm();
                      setShowForm(false);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search menu items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filterMealType}
            onChange={(e) => setFilterMealType(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Meal Types</option>
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="evening">Evening</option>
          </select>
          <div className="text-right text-sm text-gray-600">
            {filteredItems.length} items
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <p className="col-span-full text-center py-8 text-gray-500">Loading menu items...</p>
          ) : filteredItems.length === 0 ? (
            <p className="col-span-full text-center py-8 text-gray-500">No food items found</p>
          ) : (
            filteredItems.map((item) => (
              <Card key={resolveFoodId(item) || `${item.name}-${item.createdAt}`} className="border-gray-200 hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="text-2xl font-bold text-navy">৳{item.price}</p>
                      <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
                        {item.mealType}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Stock: {item.stockQuantity}</span>
                      <select
                        value={item.availability}
                        onChange={(e) =>
                          updateAvailability(
                            resolveFoodId(item),
                            e.target.value as ApiFoodItem['availability']
                          )
                        }
                        className={`px-2 py-1 rounded text-xs font-medium border-0 ${
                          item.availability === 'enough'
                            ? 'bg-success/10 text-success'
                            : item.availability === 'limited'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-danger/10 text-danger'
                        }`}
                      >
                        <option value="enough">Enough</option>
                        <option value="limited">Limited</option>
                        <option value="sold-out">Sold Out</option>
                      </select>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startEdit(item)}
                      className="w-full flex items-center gap-2 justify-center"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteFood(resolveFoodId(item))}
                      className="w-full text-danger hover:bg-danger/10 flex items-center gap-2 justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminMenu;
