import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Users } from 'lucide-react';
import { adminApi, ApiFacultyReservation } from '@/lib/api';
import { toast } from 'sonner';
import DeleteOldAction from '@/components/common/DeleteOldAction';

const statusOptions: Array<ApiFacultyReservation['status']> = [
  'reserved',
  'checked-in',
  'completed',
  'cancelled',
];

const AdminFacultyReservations = () => {
  const [reservations, setReservations] = useState<ApiFacultyReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [campusFilter, setCampusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isDeletingOldReservations, setIsDeletingOldReservations] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedReservationIds, setSelectedReservationIds] = useState<string[]>([]);

  const loadReservations = async () => {
    try {
      const response = await adminApi.listFacultyReservations({
        status: statusFilter === 'all' ? undefined : statusFilter,
        university: campusFilter === 'all' ? undefined : campusFilter,
      });
      setReservations(response.reservations);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    void loadReservations();
  }, [statusFilter, campusFilter]);

  const updateStatus = async (reservationId: string, status: ApiFacultyReservation['status']) => {
    setUpdatingId(reservationId);
    try {
      const response = await adminApi.updateFacultyReservation(reservationId, { status });
      setReservations((prev) =>
        prev.map((reservation) => (reservation.id === reservationId ? response.reservation : reservation))
      );
      toast.success('Reservation updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update reservation');
    } finally {
      setUpdatingId(null);
    }
  };

  const reservationStats = useMemo(
    () => ({
      total: reservations.length,
      reserved: reservations.filter((reservation) => reservation.status === 'reserved').length,
      active: reservations.filter((reservation) =>
        ['reserved', 'checked-in'].includes(reservation.status)
      ).length,
    }),
    [reservations]
  );

  const getStatusBadge = (status: ApiFacultyReservation['status']) => {
    if (status === 'reserved') return <Badge className="bg-navy/10 text-navy border-0">Reserved</Badge>;
    if (status === 'checked-in') return <Badge className="bg-navy/10 text-navy border-0">Checked In</Badge>;
    if (status === 'completed') return <Badge className="bg-navy/10 text-navy border-0">Completed</Badge>;
    return <Badge className="bg-gray-100 text-gray-700 border-0">Cancelled</Badge>;
  };

  const handleDeleteVeryOldReservations = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldReservations(true);
    try {
      const response = await adminApi.cleanupOldRecords({ targets: ['reservations'] });
      await loadReservations();
      toast.success(response.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete old reservations');
    } finally {
      setIsDeletingOldReservations(false);
    }
  };

  const handleDeleteSelectedReservations = async () => {
    if (selectedReservationIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedReservationIds.length} selected reservation(s)?`)) return;

    setIsDeletingOldReservations(true);
    try {
      await Promise.all(selectedReservationIds.map((id) => adminApi.deleteFacultyReservation(id)));
      setReservations((prev) => prev.filter((r) => !selectedReservationIds.includes(r.id)));
      toast.success(`Deleted ${selectedReservationIds.length} reservation(s).`);
      setSelectedReservationIds([]);
      setIsSelectionMode(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete selected reservations');
    } finally {
      setIsDeletingOldReservations(false);
    }
  };

  const toggleReservationSelection = (id: string) => {
    setSelectedReservationIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Faculty Reservations</h1>
          <div className="sm:text-right">
            <p className="text-gray-600 mt-1">Review and manage all faculty table reservations.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Total Reservations</p>
              <p className="text-3xl font-bold text-navy mt-2">{reservationStats.total}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Pending Action</p>
              <p className="text-3xl font-bold text-navy mt-2">{reservationStats.reserved}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Active Today</p>
              <p className="text-3xl font-bold text-navy mt-2">{reservationStats.active}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-gray-200">
          <CardHeader>
            <CardTitle>Filter Reservations</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statusOptions.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={campusFilter} onValueChange={setCampusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by campus" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All campuses</SelectItem>
                <SelectItem value="BUET">BUET</SelectItem>
                <SelectItem value="CUET">CUET</SelectItem>
                <SelectItem value="KUET">KUET</SelectItem>
                <SelectItem value="RUET">RUET</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Reservation Queue</CardTitle>
              <DeleteOldAction
                className="border-navy/40 text-navy hover:bg-navy/10"
                loading={isDeletingOldReservations}
                buttonLabel="Delete"
                confirmLabel="Delete"
                onConfirm={handleDeleteVeryOldReservations}
                isSelectionMode={isSelectionMode}
                onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedReservationIds([]); }}
                onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedReservationIds([]); }}
                selectedIds={selectedReservationIds}
                totalCount={reservations.length}
                onSelectAll={() => setSelectedReservationIds(reservations.map((r) => r.id))}
                onDeselectAll={() => setSelectedReservationIds([])}
                onConfirmSelected={handleDeleteSelectedReservations}
              />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-gray-500">Loading reservations...</p>
            ) : reservations.length === 0 ? (
              <p className="text-sm text-gray-500">No faculty reservations found.</p>
            ) : (
              <div className="space-y-3">
                {reservations.map((reservation) => {
                  const userInfo =
                    reservation.user && typeof reservation.user !== 'string' ? reservation.user : null;
                  const isSelected = selectedReservationIds.includes(reservation.id);
                  return (
                    <div
                      key={reservation.id}
                      className={`rounded-lg border p-4 bg-white transition-colors ${
                        isSelectionMode && isSelected
                          ? 'border-navy/40 bg-navy/5'
                          : 'border-gray-200 hover:border-navy/30'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          {isSelectionMode && (
                            <input
                              type="checkbox"
                              className="mt-1 h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer flex-shrink-0"
                              checked={isSelected}
                              onChange={() => toggleReservationSelection(reservation.id)}
                            />
                          )}
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-gray-900">{userInfo?.name || 'Faculty User'}</p>
                              {getStatusBadge(reservation.status)}
                              <Badge variant="outline">{reservation.university}</Badge>
                            </div>

                            <div className="text-sm text-gray-600 flex flex-wrap items-center gap-4">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {new Date(reservation.reservedDate).toLocaleDateString()}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {reservation.timeSlot.start} - {reservation.timeSlot.end}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-4 h-4" />
                                {reservation.seatsReserved} seat(s)
                              </span>
                            </div>

                            <p className="text-sm text-gray-600">
                              Zone: <span className="font-medium capitalize">{reservation.diningZone}</span>
                              {reservation.notes ? ` • Note: ${reservation.notes}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {statusOptions.map((nextStatus) => (
                            <Button
                              key={nextStatus}
                              size="sm"
                              variant={reservation.status === nextStatus ? 'default' : 'outline'}
                              disabled={reservation.status === nextStatus || updatingId === reservation.id}
                              onClick={() => updateStatus(reservation.id, nextStatus)}
                            >
                              {nextStatus}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminFacultyReservations;
