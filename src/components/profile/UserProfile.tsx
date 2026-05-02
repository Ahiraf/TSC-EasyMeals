import { useEffect, useState } from 'react';
import { Mail, MapPin, Users, Leaf, AlertCircle, Edit2, Save, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getLocalUser, setLocalUser } from '@/lib/auth';
import { facultyApi, ApiFacultyProfile } from '@/lib/api';
import { toast } from 'sonner';

interface UserProfileData extends ApiFacultyProfile {
  photo?: string;
}

const UserProfile = () => {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDepartment, setEditedDepartment] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const currentUser = getLocalUser();
  const isFaculty = currentUser?.role === 'faculty';

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (isFaculty) {
          const response = await facultyApi.getProfile();
          setProfile(response.user);
          setEditedName(response.user.name);
          setEditedDepartment(response.user.department || '');
        } else {
          // For students, use the local user data
          setProfile({
            id: currentUser?.id || '',
            name: currentUser?.name || '',
            email: currentUser?.email || '',
            role: currentUser?.role || 'student',
            university: currentUser?.university || '',
            isFacultyVerified: false,
            department: 'Computer Science',
            preferredDiningZone: 'general',
            notificationPreferences: {
              mealReady: true,
              crowdAlerts: true,
              specialMenu: true,
              preorderReminder: true,
            },
          });
          setEditedName(currentUser?.name || '');
          setEditedDepartment('Computer Science');
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [isFaculty, currentUser]);

  const handleSaveProfile = async () => {
    if (!editedName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    setIsSaving(true);
    try {
      if (isFaculty) {
        await facultyApi.updateProfile({
          name: editedName,
          department: editedDepartment,
        });
        setProfile({
          ...profile!,
          name: editedName,
          department: editedDepartment,
        });
        toast.success('Profile updated successfully');
      } else {
        // For students, update local storage
        if (currentUser) {
          setLocalUser({
            ...currentUser,
            name: editedName,
          });
          setProfile({
            ...profile!,
            name: editedName,
            department: editedDepartment,
          });
          toast.success('Profile updated successfully');
        }
      }
      setIsEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedName(profile?.name || '');
    setEditedDepartment(profile?.department || '');
    setIsEditing(false);
  };

  const getRoleColor = (role: string) => {
    if (role === 'faculty') return 'bg-purple-100 text-purple-800';
    if (role === 'student') return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getRoleLabel = (role: string) => {
    if (role === 'faculty') return 'Faculty Member';
    if (role === 'student') return 'Student';
    return role;
  };

  if (loading) {
    return (
      <Card className="border-gray-200 mb-8">
        <CardContent className="p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-24 bg-gray-200 rounded-lg"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <Card className="border-gray-200 mb-8 overflow-hidden">
      {/* Profile Header Background */}
      <div className="h-32 bg-gradient-to-r from-navy via-navy/80 to-navy/60"></div>

      <CardContent className="p-8 -mt-16 relative z-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Profile Avatar and Basic Info */}
          <div className="flex flex-col items-center md:items-start flex-shrink-0">
            <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-navy to-navy/80 border-4 border-white shadow-lg flex items-center justify-center mb-4">
              <div className="text-5xl font-bold text-white">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <div className="flex-1 space-y-6">
            {/* Name Section with Edit Button */}
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {isEditing ? (
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">Full Name</label>
                      <Input
                        value={editedName}
                        onChange={(e) => setEditedName(e.target.value)}
                        placeholder="Enter your full name"
                        className="border-gray-300"
                      />
                    </div>
                    {isFaculty && (
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-1 block">Department</label>
                        <Input
                          value={editedDepartment}
                          onChange={(e) => setEditedDepartment(e.target.value)}
                          placeholder="Enter your department"
                          className="border-gray-300"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <h1 className="text-3xl font-bold text-navy mb-2">{profile.name}</h1>
                    <div className="flex flex-wrap gap-3 items-center">
                      <Badge className={`${getRoleColor(profile.role)} border-0 text-sm px-3 py-1`}>
                        {getRoleLabel(profile.role)}
                      </Badge>
                      {isFaculty && profile.isFacultyVerified && (
                        <Badge className="bg-green-100 text-green-800 border-0 text-sm px-3 py-1">
                          ✓ Verified Faculty
                        </Badge>
                      )}
                      {isFaculty && !profile.isFacultyVerified && (
                        <Badge className="bg-yellow-100 text-yellow-800 border-0 text-sm px-3 py-1">
                          Pending Verification
                        </Badge>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Edit/Save/Cancel Buttons */}
              <div className="flex gap-2 ml-4">
                {isEditing ? (
                  <>
                    <Button
                      size="sm"
                      className="bg-navy hover:bg-navy/90"
                      onClick={handleSaveProfile}
                      disabled={isSaving}
                    >
                      <Save className="w-4 h-4 mr-1" />
                      {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={isSaving}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                    className="border-navy text-navy hover:bg-navy/10"
                  >
                    <Edit2 className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                )}
              </div>
            </div>

            {/* Contact & Location Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 text-gray-700">
                <Mail className="w-5 h-5 text-navy flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium break-all">{profile.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <MapPin className="w-5 h-5 text-navy flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600">University</p>
                  <p className="font-medium">{profile.university}</p>
                </div>
              </div>

              {profile.department && !isEditing && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Users className="w-5 h-5 text-navy flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-600">Department</p>
                    <p className="font-medium">{profile.department}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Preferences Section */}
            <div className="pt-4 border-t border-gray-200">
              <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                <Leaf className="w-5 h-5" />
                Dining Preferences
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {isFaculty && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-200">
                    <p className="text-sm text-gray-600 mb-2">Preferred Dining Zone</p>
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-full bg-navy"></span>
                      <span className="font-medium capitalize text-navy">
                        {profile.preferredDiningZone}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-4 bg-slate-50 rounded-xl border border-gray-200">
                  <p className="text-sm text-gray-600 mb-2">Meal Preferences</p>
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-green-600" />
                    <span className="font-medium text-navy">Vegetarian Option Available</span>
                  </div>
                </div>

                {isFaculty && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-200">
                    <p className="text-sm text-gray-600 mb-2">Pre-order</p>
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-full bg-green-600"></span>
                      <span className="font-medium text-navy">
                        {profile.preorderEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                )}

                {isFaculty && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-gray-200">
                    <p className="text-sm text-gray-600 mb-2">Feedback Type</p>
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-full bg-navy"></span>
                      <span className="font-medium text-navy capitalize">
                        {profile.feedbackPreference || 'named'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Notification Preferences */}
            {isFaculty && (
              <div className="pt-4 border-t border-gray-200">
                <h3 className="font-bold text-navy mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Notification Preferences
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(profile.notificationPreferences || {}).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-gray-200">
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                          value
                            ? 'bg-navy border-navy'
                            : 'bg-white border-gray-300'
                        }`}
                      >
                        {value && <span className="text-white text-xs">✓</span>}
                      </div>
                      <span className="text-sm font-medium text-navy capitalize">
                        {key
                          .replace(/([A-Z])/g, ' $1')
                          .replace(/^./, (str) => str.toUpperCase())}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserProfile;
