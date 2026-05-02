import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, CheckCircle, Clock } from 'lucide-react';
import { adminApi, ApiEventOrder, eventOrderApi } from '@/lib/api';
import DeleteOldAction from '@/components/common/DeleteOldAction';

const sortEventsByNewest = (items: ApiEventOrder[]) =>
  [...items].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

const AdminEvents = () => {
  const [events, setEvents] = useState<ApiEventOrder[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<ApiEventOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [isDeletingOldBookings, setIsDeletingOldBookings] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);

  const getRoleText = (role: string) => {
    return role === 'faculty' ? 'Faculty' : 'Student';
  };

  const getRoleBadgeStyle = (role: string) => {
    if (role === 'faculty') {
      return 'bg-navy/10 text-navy';
    }
    return 'bg-navy/5 text-navy';
  };

  const fetchEvents = useCallback(async (silent = false) => {
    try {
      const response = await eventOrderApi.listAdmin();
      setEvents(sortEventsByNewest(response.eventOrders));
    } catch (error) {
      if (!silent) {
        toast.error(error instanceof Error ? error.message : 'Failed to load events');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const refreshEvents = () => {
      void fetchEvents(true);
    };

    const interval = window.setInterval(refreshEvents, 10000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshEvents();
      }
    };

    window.addEventListener('focus', refreshEvents);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshEvents);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [fetchEvents]);

  useEffect(() => {
    let filtered = events;

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (event) =>
          (event.eventName || '').toLowerCase().includes(lower) ||
          (event.venue || '').toLowerCase().includes(lower) ||
          (event.user?.name || '').toLowerCase().includes(lower) ||
          (event.id || '').toLowerCase().includes(lower)
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((event) => event.status === filterStatus);
    }

    if (filterRole !== 'all') {
      filtered = filtered.filter((event) => (event.user?.role || 'student') === filterRole);
    }

    setFilteredEvents(filtered);
  }, [events, searchTerm, filterStatus, filterRole]);

  const updateEvent = async (eventId: string, updates: Partial<Pick<ApiEventOrder, 'status' | 'notes'>>) => {
    try {
      const response = await eventOrderApi.update(eventId, updates);
      setEvents((prev) =>
        sortEventsByNewest(
          prev.map((event) => (event.id === eventId ? response.eventOrder : event))
        )
      );
      toast.success('Event booking updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update event');
    }
  };

  const pendingEvents = events.filter((event) => event.status === 'pending').length;
  const confirmedEvents = events.filter((event) => event.status === 'confirmed').length;
  const studentEvents = events.filter(e => (e.user?.role || 'student') === 'student').length;
  const facultyEvents = events.filter(e => e.user?.role === 'faculty').length;

  const handleDeleteVeryOldBookings = async () => {
    if (!window.confirm('Delete old records?')) return;

    setIsDeletingOldBookings(true);
    try {
      const response = await adminApi.cleanupOldRecords({ targets: ['bookings'] });
      await fetchEvents(true);
      toast.success(response.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete old bookings');
    } finally {
      setIsDeletingOldBookings(false);
    }
  };

  const handleDeleteSelectedEvents = async () => {
    if (selectedEventIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedEventIds.length} selected event(s)?`)) return;

    setIsDeletingOldBookings(true);
    try {
      await Promise.all(selectedEventIds.map((id) => eventOrderApi.adminDelete(id)));
      setEvents((prev) => sortEventsByNewest(prev.filter((e) => !selectedEventIds.includes(e.id))));
      toast.success(`Deleted ${selectedEventIds.length} event booking(s).`);
      setSelectedEventIds([]);
      setIsSelectionMode(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete selected events');
    } finally {
      setIsDeletingOldBookings(false);
    }
  };

  const toggleEventSelection = (id: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Event Booking Management</h1>
          <div className="sm:text-right">
            <p className="text-gray-600 mt-1">Manage event catering requests from Students & Faculty</p>
            <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => fetchEvents()}>
                Refresh
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Total Requests</p>
              <p className="text-3xl font-bold text-navy">{events.length}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Pending</p>
              <p className="text-3xl font-bold text-navy">{pendingEvents}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className="text-sm text-gray-600 mb-1">Confirmed</p>
              <p className="text-3xl font-bold text-navy">{confirmedEvents}</p>
            </CardContent>
          </Card>
          <Card className="border-navy/20 bg-navy/5">
            <CardContent className="p-6">
              <p className="text-sm text-navy mb-1">Student Events</p>
              <p className="text-3xl font-bold text-navy">{studentEvents}</p>
            </CardContent>
          </Card>
          <Card className="border-navy/20 bg-navy/5">
            <CardContent className="p-6">
              <p className="text-sm text-navy mb-1">Faculty Events</p>
              <p className="text-3xl font-bold text-navy">{facultyEvents}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Users</option>
            <option value="student">Students Only</option>
            <option value="faculty">Faculty Only</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="text-right text-sm text-gray-600">
            {filteredEvents.length} events
          </div>
        </div>

        <Card className="border-gray-200">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Event Bookings (Students & Faculty)</CardTitle>
              <DeleteOldAction
                className="border-navy/40 text-navy hover:bg-navy/10"
                loading={isDeletingOldBookings}
                buttonLabel="Delete"
                confirmLabel="Delete"
                onConfirm={handleDeleteVeryOldBookings}
                isSelectionMode={isSelectionMode}
                onEnterSelectionMode={() => { setIsSelectionMode(true); setSelectedEventIds([]); }}
                onExitSelectionMode={() => { setIsSelectionMode(false); setSelectedEventIds([]); }}
                selectedIds={selectedEventIds}
                totalCount={filteredEvents.length}
                onSelectAll={() => setSelectedEventIds(filteredEvents.map((e) => e.id))}
                onDeselectAll={() => setSelectedEventIds([])}
                onConfirmSelected={handleDeleteSelectedEvents}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    {isSelectionMode && <th className="px-4 py-3 w-10" />}
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Event Name</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Organizer</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Role</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Date</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Venue</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Guests</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Notes</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                    <th className="text-center px-4 py-3 font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-gray-500">
                        Loading event bookings...
                      </td>
                    </tr>
                  ) : filteredEvents.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-gray-500">
                        No event bookings found
                      </td>
                    </tr>
                  ) : (
                    filteredEvents.map((event) => (
                      <tr
                        key={event.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                          isSelectionMode && selectedEventIds.includes(event.id) ? 'bg-navy/5' : ''
                        }`}
                      >
                        {isSelectionMode && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-gray-300 accent-navy cursor-pointer"
                              checked={selectedEventIds.includes(event.id)}
                              onChange={() => toggleEventSelection(event.id)}
                            />
                          </td>
                        )}
                        <td className="px-4 py-3 font-semibold max-w-xs truncate">
                          {event.eventName}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {event.user?.name || 'Unknown'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRoleBadgeStyle(event.user?.role || 'student')}`}>
                            {getRoleText(event.user?.role || 'student')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {new Date(event.eventDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{event.venue}</td>
                        <td className="px-4 py-3 text-gray-600">{event.totalQuantity}</td>
                        <td className="px-4 py-3 font-semibold">৳{event.totalAmount}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-xs">
                          {editingNotesId === event.id ? (
                            <div className="flex gap-2">
                              <Input
                                value={notesDraft}
                                onChange={(e) => setNotesDraft(e.target.value)}
                                placeholder="Add special instructions"
                                className="h-8"
                              />
                              <Button
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => {
                                  updateEvent(event.id, { notes: notesDraft || '' });
                                  setEditingNotesId(null);
                                  setNotesDraft('');
                                }}
                              >
                                Save
                              </Button>
                            </div>
                          ) : (
                            <button
                              className="text-left hover:underline"
                              onClick={() => {
                                setEditingNotesId(event.id);
                                setNotesDraft(event.notes || '');
                              }}
                            >
                              {event.notes || 'Add note'}
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                              event.status === 'rejected'
                                ? 'bg-danger/10 text-danger'
                                : 'bg-navy/10 text-navy'
                            }`}
                          >
                            {event.status === 'confirmed' || event.status === 'rejected' ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                            {event.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {event.status === 'pending' && (
                            <div className="flex gap-2 justify-center">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateEvent(event.id, { status: 'confirmed' })}
                                className="text-xs"
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateEvent(event.id, { status: 'rejected' })}
                                className="text-xs text-danger hover:bg-danger/10"
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                          {event.status !== 'pending' && (
                            <span className="text-xs capitalize text-gray-600 font-semibold">
                              {event.status === 'confirmed' ? '✓ Accepted' : '✗ Rejected'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminEvents;
