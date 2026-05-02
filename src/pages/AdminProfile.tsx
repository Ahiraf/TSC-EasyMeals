import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, MapPin, Edit2, Save, X, Camera } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getLocalUser, setLocalUser } from '@/lib/auth';
import { authApi } from '@/lib/api';
import { toast } from 'sonner';

interface ProfileData {
  name?: string;
  email?: string;
  university?: string;
  role?: string;
  department?: string;
  photoUrl?: string;
}

const AdminProfile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDepartment, setEditedDepartment] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const currentUser = getLocalUser();
  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    if (!currentUser || !isAdmin) {
      navigate('/admin');
      return;
    }

    const loadProfile = async () => {
      try {
        const response = await authApi.me();
        setProfile(response.user);
        setEditedName(response.user.name);
        setEditedDepartment(response.user.department || '');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load profile');
        setProfile(currentUser);
        setEditedName(currentUser.name);
        setEditedDepartment(currentUser.department || '');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [currentUser, isAdmin, navigate]);

  const handleSaveProfile = async () => {
    if (!editedName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    setIsSaving(true);
    try {
      await authApi.updateProfile({
        name: editedName,
        department: editedDepartment,
      });

      const updatedUser = {
        ...currentUser!,
        name: editedName,
        department: editedDepartment || undefined,
      };
      setLocalUser(updatedUser);

      setProfile({
        ...profile!,
        name: editedName,
        department: editedDepartment || undefined,
      });

      setIsEditing(false);
      toast.success('Profile updated successfully');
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

  if (loading) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-96 bg-gray-200 rounded-3xl"></div>
        </div>
      </AdminLayout>
    );
  }

  if (!profile) {
    return (
      <AdminLayout>
        <Card className="border-0 shadow-2xl rounded-3xl">
          <CardContent className="p-12">
            <p className="text-center text-gray-600 text-lg">Profile information could not be loaded.</p>
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto">
        {/* Main Profile Card */}
        <Card className="border-0 shadow-2xl rounded-3xl overflow-hidden mb-8">
          {/* Header Background */}
          <div className="h-48 bg-gradient-to-r from-navy via-navy/90 to-blue-600 relative">
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-48 -mt-48"></div>
              <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full -ml-36 -mb-36"></div>
            </div>
          </div>

          <CardContent className="px-8 py-10 -mt-24 relative z-10">
            <div className="flex flex-col lg:flex-row gap-10">
              {/* Profile Avatar & Photo Section */}
              <div className="flex flex-col items-center lg:items-start flex-shrink-0">
                <div className="relative mb-6">
                  <div className="w-48 h-48 rounded-3xl bg-gradient-to-br from-navy to-navy/80 border-6 border-white shadow-2xl flex items-center justify-center overflow-hidden">
                    {profile.photoUrl ? (
                      <img src={profile.photoUrl} alt={profile.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-7xl font-bold text-white">
                        {profile.name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <button className="absolute bottom-2 right-2 p-3 bg-white rounded-full shadow-lg hover:bg-slate-50 transition-colors border-2 border-navy">
                    <Camera className="w-5 h-5 text-navy" />
                  </button>
                </div>
                <p className="text-sm text-gray-600 text-center lg:text-left">Click camera to update photo</p>
              </div>

              {/* Profile Info Section */}
              <div className="flex-1">
                {/* Edit Button */}
                <div className="flex justify-end mb-6">
                  {isEditing ? (
                    <div className="flex gap-3">
                      <Button
                        size="lg"
                        className="bg-navy hover:bg-navy/90 text-white rounded-xl px-8"
                        onClick={handleSaveProfile}
                        disabled={isSaving}
                      >
                        <Save className="w-5 h-5 mr-2" />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        className="rounded-xl px-8 border-2 border-gray-300"
                        onClick={handleCancel}
                        disabled={isSaving}
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-2 border-navy text-navy hover:bg-navy/10 rounded-xl px-8"
                      onClick={() => setIsEditing(true)}
                    >
                      <Edit2 className="w-5 h-5 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>

                {/* Name & Role */}
                <div className="mb-8">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-bold text-gray-700 mb-2 block">FULL NAME</label>
                        <Input
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          placeholder="Enter your full name"
                          className="text-lg px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-navy"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-bold text-gray-700 mb-2 block">DEPARTMENT</label>
                        <Input
                          value={editedDepartment}
                          onChange={(e) => setEditedDepartment(e.target.value)}
                          placeholder="Enter your department (optional)"
                          className="text-lg px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-navy"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <h1 className="text-5xl font-bold text-navy mb-4">{profile.name}</h1>
                      <div className="flex flex-wrap gap-3 items-center">
                        <Badge className="bg-red-100 text-red-800 border-0 text-lg px-6 py-2 rounded-full">
                          Admin
                        </Badge>
                      </div>
                    </>
                  )}
                </div>

                {/* Contact Information */}
                <div className="space-y-5 bg-slate-50 p-6 rounded-2xl">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-navy/10 rounded-xl flex-shrink-0">
                      <Mail className="w-6 h-6 text-navy" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-600">EMAIL</p>
                      <p className="text-lg font-medium text-navy break-all">{profile.email}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-navy/10 rounded-xl flex-shrink-0">
                      <MapPin className="w-6 h-6 text-navy" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-gray-600">UNIVERSITY</p>
                      <p className="text-lg font-medium text-navy">{profile.university}</p>
                    </div>
                  </div>

                  {profile.department && (
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-navy/10 rounded-xl flex-shrink-0">
                        <MapPin className="w-6 h-6 text-navy" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-gray-600">DEPARTMENT</p>
                        <p className="text-lg font-medium text-navy">{profile.department}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Admin Info Card */}
        <Card className="border-0 shadow-xl rounded-3xl">
          <CardContent className="p-8">
            <h2 className="text-3xl font-bold text-navy mb-8">Admin Privileges</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Menu Management */}
              <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border-2 border-blue-200">
                <h3 className="text-xl font-bold text-blue-900 mb-2">Menu Management</h3>
                <p className="text-blue-700">Add, edit, and manage food items</p>
              </div>

              {/* Order Management */}
              <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border-2 border-green-200">
                <h3 className="text-xl font-bold text-green-900 mb-2">Order Management</h3>
                <p className="text-green-700">View and confirm orders from students and faculty</p>
              </div>

              {/* Gallery Management */}
              <div className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border-2 border-purple-200">
                <h3 className="text-xl font-bold text-purple-900 mb-2">Gallery Management</h3>
                <p className="text-purple-700">Upload and manage gallery photos</p>
              </div>

              {/* Analytics & Reporting */}
              <div className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border-2 border-orange-200">
                <h3 className="text-xl font-bold text-orange-900 mb-2">Analytics & Reporting</h3>
                <p className="text-orange-700">View sales and order analytics</p>
              </div>
            </div>

            <div className="mt-8 p-6 bg-slate-50 border-2 border-slate-200 rounded-2xl">
              <p className="text-slate-900 text-sm">
                <span className="font-bold">Admin Dashboard:</span> You have full access to the admin portal where you can manage all aspects of the EasyMeals system. Use the navigation menu to access different management sections.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminProfile;
