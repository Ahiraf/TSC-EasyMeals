import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { getLocalUser } from '@/lib/auth';
import { orderApi, eventOrderApi, ApiOrder, ApiEventOrder } from '@/lib/api';

const GALLERY_STORAGE_KEY = 'easymeals-gallery-uploaded';

type GalleryItem = { id: string; title: string; campus: string; url: string; uploadedAt: string };

const Admin = () => {
  const currentUser = getLocalUser();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [eventOrders, setEventOrders] = useState<ApiEventOrder[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  const [GalleryTitle, setGalleryTitle] = useState('');
  const [GalleryCampus, setGalleryCampus] = useState<'BUET' | 'CUET' | 'KUET' | 'RUET'>('BUET');
  const [GalleryUrl, setGalleryUrl] = useState('');

  useEffect(() => {
    const loadFromLocalGallery = () => {
      try {
        const raw = localStorage.getItem(GALLERY_STORAGE_KEY);
        if (raw) {
          setGallery(JSON.parse(raw) as GalleryItem[]);
        }
      } catch {
        setGallery([]);
      }
    };

    loadFromLocalGallery();
  }, []);

  useEffect(() => {
    const fetchAdminData = async () => {
      if (!currentUser || currentUser.role !== 'admin') {
        setLoading(false);
        return;
      }

      try {
        // Fetch from backend API instead of Supabase - gets both student and faculty orders
        const [ordersRes, eventOrdersRes] = await Promise.all([
          orderApi.listAdmin(),
          eventOrderApi.listAdmin(),
        ]);

        setOrders(ordersRes.orders || []);
        setEventOrders(eventOrdersRes.eventOrders || []);
      } catch (err) {
        console.error(err);
        toast.error('An error occurred while loading admin dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [currentUser]);

  const saveLocalGallery = (items: GalleryItem[]) => {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items));
    setGallery(items);
  };

  const confirmOrder = async (orderId: string) => {
    try {
      const response = await orderApi.update(orderId, { 
        status: 'confirmed' as const,
        paymentStatus: 'paid' as const
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? response.order : o)));
      toast.success('Order confirmed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to confirm order');
    }
  };

  const confirmEventOrder = async (eventId: string) => {
    try {
      const response = await eventOrderApi.update(eventId, { status: 'confirmed' as const });
      setEventOrders((prev) => prev.map((item) => (item.id === eventId ? response.eventOrder : item)));
      toast.success('Event order confirmed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to confirm event order');
    }
  };

  const handleUploadGallery = (e: React.FormEvent) => {
    e.preventDefault();

    if (!GalleryTitle || !GalleryUrl) {
      toast.error('Fill all gallery fields');
      return;
    }

    const newItem: GalleryItem = {
      id: `${Date.now()}`,
      title: GalleryTitle,
      campus: GalleryCampus,
      url: GalleryUrl,
      uploadedAt: new Date().toISOString(),
    };

    saveLocalGallery([newItem, ...gallery]);
    setGalleryTitle('');
    setGalleryUrl('');
    toast.success('Photo uploaded to gallery');
  };

  const getUserName = (order: ApiOrder) => {
    return order.user?.name || 'Unknown User';
  };

  const getUserRole = (order: ApiOrder) => {
    return order.user?.role || 'unknown';
  };

  const getEventUserName = (event: ApiEventOrder) => {
    return event.user?.name || 'Unknown User';
  };

  const getEventUserRole = (event: ApiEventOrder) => {
    return event.user?.role || 'unknown';
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="rounded-xl border p-8 text-center">
          <h1 className="text-2xl font-semibold mb-2">Please login to access admin portal</h1>
          <Link to="/login">
            <Button>Go to Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-3xl font-bold mb-4">Unauthorized</h1>
          <p className="text-muted-foreground">You need an admin account to access this page.</p>
          <Link to="/dashboard">
            <Button className="mt-6">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Admin Portal</h1>
            <p className="text-muted-foreground">Welcome back, {currentUser.name}. Manage operations from here.</p>
          </div>
          <Link to="/admin/profile">
            <Button variant="outline" className="border-navy text-navy hover:bg-navy/10">
              View Profile
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-gray-200">
            <CardHeader><CardTitle>Total Orders</CardTitle></CardHeader>
            <CardContent>{orders.length}</CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardHeader><CardTitle>Pending Orders</CardTitle></CardHeader>
            <CardContent>{orders.filter(o => o.status !== 'confirmed' && o.status !== 'completed').length}</CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardHeader><CardTitle>Pending Event Orders</CardTitle></CardHeader>
            <CardContent>{eventOrders.filter(e => e.status !== 'confirmed' && e.status !== 'completed').length}</CardContent>
          </Card>
        </div>

        {loading ? (
          <div className="text-center py-16">Loading admin data...</div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="border-gray-200">
              <CardHeader><CardTitle>Order Management (Students & Faculty)</CardTitle></CardHeader>
              <CardContent>
                {orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No orders yet.</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {orders.map((order) => (
                      <div key={order.id} className="rounded-lg border p-3 bg-white hover:bg-gray-50">
                        <p className="font-semibold text-sm">Order {order.id?.slice(-8)}</p>
                        <p className="text-xs text-muted-foreground">
                          👤 {getUserName(order)} <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded ml-2">({getUserRole(order)})</span>
                        </p>
                        <p className="text-xs text-muted-foreground">Items: {order.items?.length || 0} • Total: ৳{order.totalAmount}</p>
                        <p className="text-xs text-muted-foreground">Status: <span className={`font-semibold ${order.status === 'confirmed' ? 'text-green-600' : 'text-yellow-600'}`}>{order.status}</span> / <span className={order.paymentStatus === 'paid' ? 'text-green-600' : 'text-red-600'}>{order.paymentStatus}</span></p>
                        <div className="mt-2 flex gap-2">
                          {order.status !== 'confirmed' && (
                            <Button size="sm" variant="outline" onClick={() => confirmOrder(order.id)}>Confirm</Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => setOrders((prev) => prev.filter((o) => o.id !== order.id))}>Remove</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-gray-200">
              <CardHeader><CardTitle>Event Order Management (Students & Faculty)</CardTitle></CardHeader>
              <CardContent>
                {eventOrders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No event orders yet.</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {eventOrders.map((event) => (
                      <div key={event.id} className="rounded-lg border p-3 bg-white hover:bg-gray-50">
                        <p className="font-semibold text-sm">Event: {event.eventName?.slice(0, 20)}</p>
                        <p className="text-xs text-muted-foreground">
                          👤 {getEventUserName(event)} <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded ml-2">({getEventUserRole(event)})</span>
                        </p>
                        <p className="text-xs text-muted-foreground">Venue: {event.venue} • Date: {event.eventDate?.slice(0, 10)}</p>
                        <p className="text-xs text-muted-foreground">Guests: {event.totalQuantity || 'N/A'} • Amount: ৳{event.totalAmount}</p>
                        <p className="text-xs text-muted-foreground">Status: <span className={`font-semibold ${event.status === 'confirmed' ? 'text-green-600' : 'text-yellow-600'}`}>{event.status}</span></p>
                        <div className="mt-2">
                          {event.status !== 'confirmed' && (
                            <Button size="sm" variant="outline" onClick={() => confirmEventOrder(event.id)}>Confirm</Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Card className="border-gray-200">
          <CardHeader><CardTitle>Upload Gallery Photo</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleUploadGallery} className="space-y-3">
              <div>
                <Label>Title</Label>
                <Input value={GalleryTitle} onChange={(e) => setGalleryTitle(e.target.value)} required />
              </div>

              <div>
                <Label>Campus</Label>
                <Select value={GalleryCampus} onValueChange={(value) => setGalleryCampus(value as 'BUET' | 'CUET' | 'KUET' | 'RUET')}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BUET">BUET</SelectItem>
                    <SelectItem value="CUET">CUET</SelectItem>
                    <SelectItem value="KUET">KUET</SelectItem>
                    <SelectItem value="RUET">RUET</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Image URL</Label>
                <Input value={GalleryUrl} onChange={(e) => setGalleryUrl(e.target.value)} placeholder="https://..." required />
              </div>

              <Button type="submit">Add Photo</Button>
            </form>

            {gallery.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium">Latest uploaded:</p>
                {gallery.slice(0, 3).map((img) => (
                  <div key={img.id} className="text-xs text-muted-foreground">{img.title} ({img.campus})</div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Admin;
