import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Plus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { facultyApi, ApiFacultyReservation } from '@/lib/api';
import { toast } from 'sonner';

const FacultyReservations = () => {
  const currentUser = getLocalUser();
  const [reservations, setReservations] = useState<ApiFacultyReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    diningZone: 'quiet' as 'quiet' | 'general' | 'collaborative',
    reservedDate: '',
    startTime: '',
    endTime: '',
    seatsReserved: '1',
    notes: '',
  });

  useEffect(() => {
    loadReservations();
  }, []);

  const loadReservations = async () => {
    try {
      const response = await facultyApi.getReservations();
      setReservations(response.reservations);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.reservedDate || !formData.startTime || !formData.endTime) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await facultyApi.createReservation({
        diningZone: formData.diningZone,
        reservedDate: formData.reservedDate,
        timeSlot: { start: formData.startTime, end: formData.endTime },
        seatsReserved: parseInt(formData.seatsReserved),
        notes: formData.notes,
      });

      toast.success('Reservation created successfully!');
      setIsOpen(false);
      setFormData({
        diningZone: 'quiet',
        reservedDate: '',
        startTime: '',
        endTime: '',
        seatsReserved: '1',
        notes: '',
      });
      await loadReservations();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create reservation');
    }
  };

  const handleCancel = async (reservationId: string) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) return;

    try {
      await facultyApi.cancelReservation(reservationId);
      toast.success('Reservation cancelled');
      await loadReservations();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to cancel reservation');
    }
  };

  const getZoneBadge = (zone: string) => {
    const colors: Record<string, string> = {
      quiet: 'bg-blue-100 text-blue-700',
      general: 'bg-gray-100 text-gray-700',
      collaborative: 'bg-purple-100 text-purple-700',
    };
    return <Badge className={colors[zone]}>{zone.charAt(0).toUpperCase() + zone.slice(1)}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      reserved: 'bg-blue-100 text-blue-700',
      'checked-in': 'bg-green-100 text-green-700',
      completed: 'bg-gray-100 text-gray-700',
      cancelled: 'bg-red-100 text-red-700',
    };
    return <Badge className={colors[status] || 'bg-gray-100'}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-navy mb-2">Table Reservations</h1>
              <p className="text-gray-600">Book your preferred dining zone and time slots</p>
            </div>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="bg-navy hover:bg-navy/90">
                  <Plus className="w-4 h-4 mr-2" />
                  New Reservation
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Make a Reservation</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="zone">Dining Zone</Label>
                    <select
                      id="zone"
                      value={formData.diningZone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          diningZone: e.target.value as 'quiet' | 'general' | 'collaborative',
                        })
                      }
                      className="w-full border rounded-lg p-2 mt-1"
                    >
                      <option value="quiet">Quiet Zone (Peaceful)</option>
                      <option value="general">General Area (Standard)</option>
                      <option value="collaborative">Collaborative (Discussion)</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.reservedDate}
                      onChange={(e) =>
                        setFormData({ ...formData, reservedDate: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="start">Start Time</Label>
                      <Input
                        id="start"
                        type="time"
                        value={formData.startTime}
                        onChange={(e) =>
                          setFormData({ ...formData, startTime: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="end">End Time</Label>
                      <Input
                        id="end"
                        type="time"
                        value={formData.endTime}
                        onChange={(e) =>
                          setFormData({ ...formData, endTime: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="seats">Number of Seats</Label>
                    <Input
                      id="seats"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.seatsReserved}
                      onChange={(e) =>
                        setFormData({ ...formData, seatsReserved: e.target.value })
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Any special requirements..."
                      className="w-full border rounded-lg p-2 mt-1 resize-none"
                      rows={3}
                    />
                  </div>

                  <Button type="submit" className="w-full bg-navy hover:bg-navy/90">
                    Create Reservation
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Reservations List */}
          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading reservations...</div>
          ) : reservations.length === 0 ? (
            <Card className="text-center py-12">
              <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">No reservations yet</p>
              <p className="text-sm text-gray-500">Create your first reservation to get started</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {reservations.map((reservation) => (
                <Card key={reservation.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <div className="flex items-center gap-4 mb-4">
                          {getZoneBadge(reservation.diningZone)}
                          {getStatusBadge(reservation.status)}
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-navy" />
                            <div>
                              <p className="text-sm text-gray-600">Date</p>
                              <p className="font-semibold">
                                {new Date(reservation.reservedDate).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-navy" />
                            <div>
                              <p className="text-sm text-gray-600">Time</p>
                              <p className="font-semibold">
                                {reservation.timeSlot.start} - {reservation.timeSlot.end}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <Users className="w-5 h-5 text-navy" />
                            <div>
                              <p className="text-sm text-gray-600">Seats</p>
                              <p className="font-semibold">{reservation.seatsReserved} seats</p>
                            </div>
                          </div>
                        </div>

                        {reservation.notes && (
                          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">Notes</p>
                            <p className="text-sm">{reservation.notes}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col justify-between">
                        <div />

                        <div className="flex gap-2">
                          {reservation.status === 'reserved' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 border-red-300 text-red-700 hover:bg-red-50"
                              onClick={() => handleCancel(reservation.id)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default FacultyReservations;
