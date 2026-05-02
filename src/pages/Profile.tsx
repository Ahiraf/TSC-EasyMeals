import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, MapPin, Users, Edit2, Save, X, Leaf, Camera } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getLocalUser, setLocalUser } from '@/lib/auth';
import { authApi, facultyApi, ApiFacultyProfile } from '@/lib/api';
import { toast } from 'sonner';

interface ProfileData extends Partial<ApiFacultyProfile> {
  name?: string;
  email?: string;
  university?: string;
  role?: string;
  department?: string;
  photoUrl?: string;
}

const Profile = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDepartment, setEditedDepartment] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const currentUser = getLocalUser();
  const isFaculty = currentUser?.role === 'faculty';

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    const loadProfile = async () => {
      try {
        if (isFaculty) {
          const response = await facultyApi.getProfile();
          setProfile(response.user);
          setEditedName(response.user.name);
          setEditedDepartment(response.user.department || '');
        } else {
          // For students
          const response = await authApi.me();
          setProfile(response.user);
          setEditedName(response.user.name);
          setEditedDepartment('');
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load profile');
        setProfile(currentUser);
        setEditedName(currentUser.name);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [currentUser, isFaculty, navigate]);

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
        toast.success('Profile updated successfully');
      } else {
        await authApi.updateProfile({
          name: editedName,
        });
        // Update local storage for students
        setLocalUser({
          ...currentUser!,
          name: editedName,
        });
        toast.success('Profile updated successfully');
      }

      setProfile({
        ...profile!,
        name: editedName,
        department: editedDepartment,
      });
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

  const getRoleColor = (role?: string) => {
    if (role === 'faculty') return 'bg-purple-100 text-purple-800';
    if (role === 'student') return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getRoleLabel = (role?: string) => {
    if (role === 'faculty') return 'Faculty Member';
    if (role === 'student') return 'Student';
    return role || 'User';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
        <Header isLoggedIn={true} userName={currentUser?.name || 'User'} />
        <main className="flex-1 container mx-auto px-4 py-12">
          <div className="max-w-5xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-96 bg-gray-200 rounded-3xl"></div>
              <div className="h-60 bg-gray-200 rounded-3xl"></div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
        <Header isLoggedIn={true} userName={currentUser?.name || 'User'} />
        <main className="flex-1 container mx-auto px-4 py-12">
          <div className="max-w-5xl mx-auto">
            <Card className="border-0 shadow-2xl rounded-3xl">
              <CardContent className="p-12">
                <p className="text-center text-gray-600 text-lg">Profile information could not be loaded.</p>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-blue-50 flex flex-col">
      <Header isLoggedIn={true} userName={currentUser?.name || 'User'} />

      <main className="flex-1 container mx-auto px-4 py-12">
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
                        {isFaculty && (
                          <div>
                            <label className="text-sm font-bold text-gray-700 mb-2 block">DEPARTMENT</label>
                            <Input
                              value={editedDepartment}
                              onChange={(e) => setEditedDepartment(e.target.value)}
                              placeholder="Enter your department"
                              className="text-lg px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-navy"
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <h1 className="text-5xl font-bold text-navy mb-4">{profile.name}</h1>
                        <div className="flex flex-wrap gap-3 items-center">
                          <Badge className={`${getRoleColor(profile.role)} border-0 text-lg px-6 py-2 rounded-full`}>
                            {getRoleLabel(profile.role)}
                          </Badge>
                          {isFaculty && profile.isFacultyVerified && (
                            <Badge className="bg-green-100 text-green-800 border-0 text-lg px-6 py-2 rounded-full">
                              ✓ Verified
                            </Badge>
                          )}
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

                    {profile.department && !isEditing && (
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-navy/10 rounded-xl flex-shrink-0">
                          <Users className="w-6 h-6 text-navy" />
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

          {/* Preferences Card */}
          <Card className="border-0 shadow-xl rounded-3xl">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold text-navy mb-8 flex items-center gap-3">
                <div className="p-3 bg-navy/10 rounded-xl">
                  <Leaf className="w-7 h-7 text-navy" />
                </div>
                Dining Preferences
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Vegetarian Preference */}
                <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border-2 border-green-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-green-500 text-white rounded-xl">
                      <Leaf className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-green-900">Vegetarian</h3>
                  </div>
                  <p className="text-green-700 font-medium">Available & Preferred</p>
                </div>

                {/* Non-Vegetarian */}
                <div className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border-2 border-orange-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-orange-500 text-white rounded-xl">
                      <span className="text-lg font-bold">🍗</span>
                    </div>
                    <h3 className="text-xl font-bold text-orange-900">Non-Vegetarian</h3>
                  </div>
                  <p className="text-orange-700 font-medium">Available</p>
                </div>

                {/* Vegan */}
                <div className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border-2 border-purple-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-purple-500 text-white rounded-xl">
                      <Leaf className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-purple-900">Vegan</h3>
                  </div>
                  <p className="text-purple-700 font-medium">Special Orders</p>
                </div>

                {/* Gluten-Free */}
                <div className="p-6 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl border-2 border-yellow-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-yellow-500 text-white rounded-xl">
                      <span className="text-lg font-bold">🌾</span>
                    </div>
                    <h3 className="text-xl font-bold text-yellow-900">Gluten-Free</h3>
                  </div>
                  <p className="text-yellow-700 font-medium">Available</p>
                </div>

                {/* Dairy-Free */}
                <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border-2 border-blue-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-blue-500 text-white rounded-xl">
                      <span className="text-lg font-bold">🥛</span>
                    </div>
                    <h3 className="text-xl font-bold text-blue-900">Dairy-Free</h3>
                  </div>
                  <p className="text-blue-700 font-medium">Available</p>
                </div>

                {/* Spice Level */}
                <div className="p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-2xl border-2 border-red-200">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-red-500 text-white rounded-xl">
                      <span className="text-lg font-bold">🌶️</span>
                    </div>
                    <h3 className="text-xl font-bold text-red-900">Spice Level</h3>
                  </div>
                  <p className="text-red-700 font-medium">Medium</p>
                </div>
              </div>

              <div className="mt-8 p-6 bg-blue-50 border-2 border-blue-200 rounded-2xl">
                <p className="text-blue-900 text-sm">
                  <span className="font-bold">Note:</span> Your meal preferences help us customize your dining experience. 
                  You can modify these preferences in your account settings or when placing orders.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Profile;
