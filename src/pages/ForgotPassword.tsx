import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { api } from '@/lib/api';

const ForgotPassword = () => {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Log current state on render (for debugging)
  console.log('🔄 [FORGOT PASSWORD] Component render - Step:', step, 'ResetToken:', resetToken ? resetToken.substring(0, 30) + '...' : 'EMPTY');

  // Check if token is in URL
  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    console.log('🔍 [FORGOT PASSWORD] Checking URL for token...');
    console.log('🔍 [FORGOT PASSWORD] Token from URL:', tokenFromUrl ? tokenFromUrl.substring(0, 30) + '...' : 'NOT FOUND');
    console.log('🔍 [FORGOT PASSWORD] Current step:', step);
    if (tokenFromUrl) {
      console.log('✅ [FORGOT PASSWORD] Token found, setting resetToken and step to reset');
      setResetToken(tokenFromUrl);
      setStep('reset');
    } else {
      console.log('ℹ️ [FORGOT PASSWORD] No token in URL, showing email form');
    }
  }, [searchParams]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!email) {
        toast.error('Please enter your email');
        setLoading(false);
        return;
      }

      const res = await api('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        toast.success('If an account exists with this email, you will receive a reset link');
        setEmail('');
      } else {
        toast.error(res.json?.message || 'Failed to request password reset');
      }
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🔑 [FORGOT PASSWORD] Reset password form submitted');
    console.log('🔑 [FORGOT PASSWORD] Current resetToken:', resetToken ? resetToken.substring(0, 30) + '...' : 'EMPTY');
    setLoading(true);

    try {
      if (!newPassword || !confirmPassword) {
        toast.error('Please fill in all fields');
        setLoading(false);
        return;
      }

      if (newPassword !== confirmPassword) {
        toast.error('Passwords do not match');
        setLoading(false);
        return;
      }

      if (newPassword.length < 6) {
        toast.error('Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      if (!resetToken) {
        toast.error('Reset token is missing');
        console.log('❌ Reset token is missing');
        setLoading(false);
        return;
      }

      console.log('🔑 Sending reset password request:', {
        tokenLength: resetToken?.length,
        tokenStart: resetToken?.substring(0, 20) + '...',
        passwordLength: newPassword?.length,
      });

      const res = await api('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword }),
      });

      console.log('📩 Reset password response:', {
        ok: res.ok,
        status: res.status,
        json: res.json,
      });

      if (res.ok) {
        toast.success('Password reset successfully!');
        setNewPassword('');
        setConfirmPassword('');
        setResetToken('');
        setStep('email');
      } else {
        toast.error(res.json?.message || 'Failed to reset password');
      }
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-32 pb-12">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Reset Password</CardTitle>
            <CardDescription>
              {step === 'email'
                ? 'Enter your email to receive a password reset link'
                : 'Enter your new password'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 'email' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Resetting...' : 'Reset Password'}
                </Button>
              </form>
            )}
            <div className="mt-4 text-center">
              <Button
                type="button"
                variant="ghost"
                className="text-sm text-primary hover:underline"
                onClick={() => navigate('/auth')}
              >
                Back to sign in
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default ForgotPassword;
