import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  UtensilsCrossed, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  Eye, 
  EyeOff,
  Check,
  AlertCircle,
  Info,
} from 'lucide-react';
import UniversitySelector from '@/components/auth/UniversitySelector';
import { University } from '@/types';
import { toast } from 'sonner';
import { authApi } from '@/lib/api';

const Signup = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);
  const [role, setRole] = useState<'student' | 'faculty' | 'admin'>('student');
  const [isLoading, setIsLoading] = useState(false);

  // Faculty email pattern validation
  const FACULTY_EMAIL_PATTERNS: Record<string, RegExp> = {
    'CUET': /@cuet\.ac\.bd$/i,
    'BUET': /@buet\.ac\.bd$/i,
    'KUET': /@kuet\.ac\.bd$/i,
    'RUET': /@ruet\.ac\.bd$/i,
  };

  const isFacultyEmailValid = (emailToCheck: string, university: University | null) => {
    if (!university || role !== 'faculty') return true;
    const pattern = FACULTY_EMAIL_PATTERNS[university];
    return pattern ? pattern.test(emailToCheck.toLowerCase()) : false;
  };

  const facultyEmailError = !isFacultyEmailValid(email, selectedUniversity) && role === 'faculty' && email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedUniversity) {
      toast.error('Please select your university');
      return;
    }

    if (role === 'faculty' && !isFacultyEmailValid(email, selectedUniversity)) {
      toast.error(`Please use your official faculty email from ${selectedUniversity} (e.g., name@${selectedUniversity.toLowerCase()}.ac.bd)`);
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (!passwordRequirements.every(req => req.met)) {
      toast.error('Password does not meet requirements');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await authApi.signup({
        name,
        email,
        password,
        university: selectedUniversity,
        role,
      });

      if (response.requiresEmailVerification) {
        toast.success('Please check your Gmail and verify your account in a new tab or page.');
        navigate('/login', {
          state: {
            verifyNotice: 'Please check your Gmail and verify your account in a new tab or page.',
          },
        });
      } else {
        toast.success(response.message);
        navigate('/login');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const passwordRequirements = [
    { text: 'At least 8 characters', met: password.length >= 8 },
    { text: 'Contains a number', met: /\d/.test(password) },
    { text: 'Contains uppercase letter', met: /[A-Z]/.test(password) },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Content */}
      <div className="hidden lg:flex flex-1 bg-gradient-hero items-center justify-center p-12">
        <div className="max-w-lg text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">
            Registration
          </h2>
          <p className="text-muted-foreground">
            Create an account to access TSC Dining Services
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex flex-col justify-center px-8 py-12 lg:px-16 overflow-y-auto">
        <div className="w-full max-w-md mx-auto">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary shadow-soft">
              <UtensilsCrossed className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-gradient">EasyMeals</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Create an account</h1>
            <p className="text-muted-foreground">Start ordering food in minutes</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <UniversitySelector
              selected={selectedUniversity}
              onSelect={setSelectedUniversity}
            />

            {/* Role Selection */}
            <div className="space-y-2">
              <Label>I am a</Label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    role === 'student'
                      ? 'border-primary bg-coral-light text-primary'
                      : 'border-border text-muted-foreground hover:border-primary/50'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole('faculty')}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    role === 'faculty'
                      ? 'border-primary bg-coral-light text-primary'
                      : 'border-border text-muted-foreground hover:border-primary/50'
                  }`}
                >
                  Faculty
                </button>
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    role === 'admin'
                      ? 'border-primary bg-coral-light text-primary'
                      : 'border-border text-muted-foreground hover:border-primary/50'
                  }`}
                >
                  Admin
                </button>
              </div>
            </div>

            {/* Faculty Email Format Info */}
            {role === 'faculty' && selectedUniversity && (
              <div className="p-4 bg-coral-light border border-coral-light-200 rounded-lg flex gap-3">
                <Info className="w-5 h-5 text-coral-light-700 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-coral-light-800">
                  <p className="font-semibold mb-1">Faculty Email Required</p>
                  <p>Use your official university email: <span className="font-mono bg-white px-2 py-1 rounded">name@{selectedUniversity.toLowerCase()}.ac.bd</span></p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 h-12"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder={role === 'faculty' ? "name@university.ac.bd" : "your.email@university.edu"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`pl-10 h-12 ${facultyEmailError ? 'border-red-500 focus:border-red-500' : ''}`}
                  required
                />
              </div>
              {facultyEmailError && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>Please use your official faculty email from {selectedUniversity}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {/* Password Requirements */}
              {password && (
                <div className="space-y-1 mt-2">
                  {passwordRequirements.map((req, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <Check className={`w-3 h-3 ${req.met ? 'text-success' : 'text-muted-foreground'}`} />
                      <span className={req.met ? 'text-success' : 'text-muted-foreground'}>
                        {req.text}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 h-12"
                  required
                />
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-danger">Passwords do not match</p>
              )}
            </div>

            <Button
              type="submit"
              variant="coral"
              size="lg"
              className="w-full"
              disabled={!selectedUniversity || isLoading || password !== confirmPassword || !!facultyEmailError}
            >
              {isLoading ? (
                'Creating account...'
              ) : (
                <>
                  Create Account
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
