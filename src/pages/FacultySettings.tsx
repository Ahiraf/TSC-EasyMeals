import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Shield,
  Bell,
  Lock,
  AlertTriangle,
  X,
  Plus,
  CheckCircle,
} from 'lucide-react';
import { facultyApi, ApiFacultyProfile } from '@/lib/api';
import { toast } from 'sonner';

const FacultySettings = () => {
  const currentUser = getLocalUser();
  const [profile, setProfile] = useState<ApiFacultyProfile | null>(null);
  type BlockedUser = { id: string; name: string; email: string }; const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportData, setReportData] = useState({
    userId: '',
    reason: '',
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [profileRes, blockedRes] = await Promise.all([
        facultyApi.getProfile(),
        facultyApi.getBlockedUsers(),
      ]);
      setProfile(profileRes.user);
      setBlockedUsers(blockedRes.blockedUsers);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  type PreferenceUpdate = { preferredDiningZone?: 'quiet' | 'general' | 'collaborative'; feedbackPreference?: 'named' | 'anonymous'; notificationPreferences?: Record<string, boolean>; preorderEnabled?: boolean }; const handleUpdatePreferences = async (preferences: PreferenceUpdate) => {
    try {
      await facultyApi.updatePreferences(preferences);
      toast.success('Preferences updated successfully');
      await loadSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update preferences');
    }
  };

  const handleBlockUser = async (userId: string) => {
    try {
      await facultyApi.blockUser(userId);
      toast.success('User blocked successfully');
      await loadSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to block user');
    }
  };

  const handleUnblockUser = async (userId: string) => {
    try {
      await facultyApi.unblockUser(userId);
      toast.success('User unblocked successfully');
      await loadSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to unblock user');
    }
  };

  const handleReportUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reportData.userId || !reportData.reason) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await facultyApi.reportUser(reportData.userId, reportData.reason);
      toast.success('User reported successfully. Admin will review.');
      setIsReportOpen(false);
      setReportData({ userId: '', reason: '' });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to report user');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-navy mb-2">Privacy & Safety Settings</h1>
            <p className="text-gray-600">Manage your preferences, blocked users, and safety controls</p>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading settings...</div>
          ) : (
            <>
              {/* Notification Preferences */}
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-navy" />
                    Notification Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile && (
                    <>
                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                        <div>
                          <p className="font-medium text-gray-900">Meal Ready Alerts</p>
                          <p className="text-sm text-gray-600">Get notified when your order is ready</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={profile.notificationPreferences.mealReady}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              notificationPreferences: {
                                ...profile.notificationPreferences,
                                mealReady: e.target.checked,
                              },
                            })
                          }
                          className="w-5 h-5"
                        />
                      </label>

                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                        <div>
                          <p className="font-medium text-gray-900">Crowd Level Alerts</p>
                          <p className="text-sm text-gray-600">Know when the cafeteria is busy</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={profile.notificationPreferences.crowdAlerts}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              notificationPreferences: {
                                ...profile.notificationPreferences,
                                crowdAlerts: e.target.checked,
                              },
                            })
                          }
                          className="w-5 h-5"
                        />
                      </label>

                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                        <div>
                          <p className="font-medium text-gray-900">Special Menu Notifications</p>
                          <p className="text-sm text-gray-600">Get updates on special meals and promotions</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={profile.notificationPreferences.specialMenu}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              notificationPreferences: {
                                ...profile.notificationPreferences,
                                specialMenu: e.target.checked,
                              },
                            })
                          }
                          className="w-5 h-5"
                        />
                      </label>

                      <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                        <div>
                          <p className="font-medium text-gray-900">Pre-Order Reminders</p>
                          <p className="text-sm text-gray-600">Reminders for scheduled meals</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={profile.notificationPreferences.preorderReminder}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              notificationPreferences: {
                                ...profile.notificationPreferences,
                                preorderReminder: e.target.checked,
                              },
                            })
                          }
                          className="w-5 h-5"
                        />
                      </label>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Dining Preferences */}
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-navy" />
                    Dining Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-gray-900 mb-2 block">
                          Preferred Dining Zone
                        </label>
                        <select
                          value={profile.preferredDiningZone}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              preferredDiningZone: e.target.value as 'quiet' | 'general' | 'collaborative',
                            })
                          }
                          className="w-full border rounded-lg p-3"
                        >
                          <option value="quiet">🤫 Quiet Zone (Peaceful)</option>
                          <option value="general">👥 General Area (Standard)</option>
                          <option value="collaborative">🎓 Collaborative (Discussion)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-900 mb-2 block">
                          Feedback Preference
                        </label>
                        <select
                          value={profile.feedbackPreference || 'named'}
                          onChange={(e) =>
                            handleUpdatePreferences({
                              feedbackPreference: e.target.value as 'named' | 'anonymous',
                            })
                          }
                          className="w-full border rounded-lg p-3"
                        >
                          <option value="named">Identified Feedback</option>
                          <option value="anonymous">Anonymous Feedback</option>
                        </select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Safety Controls */}
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-navy" />
                    Safety Controls
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-900 mb-3">
                        🔒 Block users to prevent them from interacting with you. Report inappropriate behavior to admins.
                      </p>
                    </div>

                    <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
                      <DialogTrigger asChild>
                        <Button className="w-full bg-red-600 hover:bg-red-700">
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          Report Inappropriate Behavior
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>Report User</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleReportUser} className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">User ID or Email</label>
                            <input
                              type="text"
                              value={reportData.userId}
                              onChange={(e) =>
                                setReportData({ ...reportData, userId: e.target.value })
                              }
                              placeholder="Enter user ID or email"
                              className="w-full border rounded-lg p-2 mt-1"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-sm font-medium">Reason for Report</label>
                            <textarea
                              value={reportData.reason}
                              onChange={(e) =>
                                setReportData({ ...reportData, reason: e.target.value })
                              }
                              placeholder="Describe the inappropriate behavior..."
                              className="w-full border rounded-lg p-2 mt-1 resize-none"
                              rows={4}
                              required
                            />
                          </div>

                          <Button type="submit" className="w-full bg-red-600 hover:bg-red-700">
                            Submit Report
                          </Button>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>

              {/* Blocked Users */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-navy" />
                    Blocked Users ({blockedUsers.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {blockedUsers.length === 0 ? (
                    <div className="text-center py-8 text-gray-600">
                      <p>You haven't blocked anyone yet</p>
                      <p className="text-sm text-gray-500 mt-2">Blocked users won't be able to interact with you</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {blockedUsers.map((user) => (
                        <div
                          key={user.id}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                        >
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{user.name}</p>
                            <p className="text-sm text-gray-600">{user.email}</p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-700 border-red-300 hover:bg-red-50"
                            onClick={() => handleUnblockUser(user.id)}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Unblock
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Info Card */}
              <Card className="mt-6 bg-navy/5 border-navy/20">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-navy mb-2">About Your Privacy</h3>
                  <ul className="space-y-2 text-sm text-navy/80">
                    <li>✓ Your preferences are saved immediately</li>
                    <li>✓ You can change settings anytime</li>
                    <li>✓ Blocked users list is completely private</li>
                    <li>✓ Reports go directly to admin for investigation</li>
                    <li>✓ You maintain full control over your interactions</li>
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default FacultySettings;
