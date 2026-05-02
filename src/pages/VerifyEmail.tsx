import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi } from '@/lib/api';
import { setLocalUser } from '@/lib/auth';
import { toast } from 'sonner';

const VerifyEmail = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const token = searchParams.get('token');

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setStatus('error');
        return;
      }

      try {
        const response = await authApi.verifyEmail(token);
        setLocalUser(response.user, response.token);
        setStatus('success');
        toast.success(response.message);
        navigate(response.user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      } catch (error) {
        setStatus('error');
        toast.error(error instanceof Error ? error.message : 'Email verification failed');
      }
    };

    verify();
  }, [navigate, token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
            <h1 className="mt-4 text-2xl font-bold">Verifying your email</h1>
            <p className="mt-2 text-muted-foreground">Please wait...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <MailCheck className="mx-auto h-10 w-10 text-success" />
            <h1 className="mt-4 text-2xl font-bold">Email verified</h1>
            <p className="mt-2 text-muted-foreground">Redirecting to your dashboard...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <MailX className="mx-auto h-10 w-10 text-danger" />
            <h1 className="mt-4 text-2xl font-bold">Verification failed</h1>
            <p className="mt-2 text-muted-foreground">
              The verification link is invalid or expired.
            </p>
            <Button className="mt-6 w-full" asChild>
              <Link to="/login">Go to Login</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
