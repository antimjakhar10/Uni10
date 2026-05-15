import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

const AdminLogin = () => {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [isNavigating, setIsNavigating] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Redirect already logged-in users away from login page
  useEffect(() => {
    console.log('[ADMIN_LOGIN] useEffect triggered', { user: user?.email, role: user?.role, isNavigating, loading });

    if (user && !isNavigating && !loading) {
      console.log('[ADMIN_LOGIN] User detected, navigating...', { user: user.email, role: user.role });
      setIsNavigating(true);
      if (user.role === 'admin') {
        console.log('[ADMIN_LOGIN] Navigating to /admin');
        navigate('/admin', { replace: true });
      } else {
        // Show access denied for non-admin users
        toast.error('Access denied. Admin privileges required.');
        // Don't redirect, let them see the login form with error message
      }
    }
  }, [user, navigate, isNavigating, loading]);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await signIn(email, password);

      if (error) {
        throw new Error(error?.message || JSON.stringify(error));
      }

      // Login successful - navigate to admin dashboard
      console.log('[ADMIN_LOGIN] Login successful, navigating to /admin');
      navigate('/admin', { replace: true });
      setLoading(false);

    } catch (err: any) {
      toast.error(err.message || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
     
      <main className="container mx-auto px-4 pt-32 pb-12">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Admin Sign In</CardTitle>
            <CardDescription>Please sign in with your admin credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default AdminLogin;