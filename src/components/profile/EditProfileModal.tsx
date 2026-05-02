import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authApi } from '@/lib/api';
import { setLocalUser, getLocalUser } from '@/lib/auth';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface EditProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const EditProfileModal = ({ open, onOpenChange, onSuccess }: EditProfileModalProps) => {
  const currentUser = getLocalUser();
  const [name, setName] = useState(currentUser?.name || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.updateProfile({
        name: name.trim(),
        department: department.trim() || undefined,
      });

      // Update local storage with new user data
      const updatedUser = { ...currentUser, ...response.user, name: name.trim() };
      if (department.trim()) {
        updatedUser.department = department.trim();
      }
      setLocalUser(updatedUser);

      toast.success('Profile updated successfully!');
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-navy">Edit Profile</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-gray-700 font-medium">
              Full Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              disabled={loading}
              className="border-gray-300"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="department" className="text-gray-700 font-medium">
              Department {currentUser?.role === 'faculty' ? <span className="text-red-500">*</span> : ''}
            </Label>
            <Input
              id="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder={
                currentUser?.role === 'faculty'
                  ? 'Enter your department (required for faculty)'
                  : 'Enter your department (optional)'
              }
              disabled={loading}
              className="border-gray-300"
            />
            <p className="text-xs text-gray-500">
              {currentUser?.role === 'faculty'
                ? 'Department is required for faculty members'
                : 'Optional field to help organize dining preferences'}
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="border-gray-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-navy hover:bg-navy/90"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileModal;
