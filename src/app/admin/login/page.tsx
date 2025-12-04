
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { KoopLogo } from '@/components/icons';
import { useAuth, initiateEmailSignIn, useUser } from '@/firebase';
import { FirebaseError } from 'firebase/app';
import { Loader2 } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  
  const [email, setEmail] = useState('admin@koop.com');
  const [password, setPassword] = useState('password');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // This effect will still handle the case where a user is ALREADY logged in
    // when they visit the login page.
    if (!isUserLoading && user) {
        router.push('/admin');
    }
  }, [user, isUserLoading, router]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // We'll listen for the next auth state change.
    const unsubscribe = onAuthStateChanged(auth,
        (loggedInUser: User | null) => {
            unsubscribe(); // We only need to listen for the first event.
            setIsLoading(false);
            if (loggedInUser) {
                // On successful login, redirect immediately.
                router.push('/admin');
            }
        },
        (error) => {
            // This error callback handles auth service issues, not login failures.
            unsubscribe();
            setIsLoading(false);
            setError("An unexpected authentication error occurred.");
            toast({
                title: "Error",
                description: "An unexpected authentication error occurred.",
                variant: "destructive"
            });
        }
    );

    // Initiate the sign-in. We add a .catch() here to handle specific login errors
    // like wrong password, which don't trigger the error callback of onAuthStateChanged.
    initiateEmailSignIn(auth, email, password, (loginError) => {
        setIsLoading(false);
        let errorMessage = "An unexpected error occurred. Please try again.";
        if (loginError) {
             if (loginError instanceof FirebaseError) {
                switch (loginError.code) {
                    case 'auth/user-not-found':
                    case 'auth/wrong-password':
                    case 'auth/invalid-credential':
                        errorMessage = "Invalid email or password.";
                        break;
                    case 'auth/invalid-email':
                        errorMessage = "Please enter a valid email address.";
                        break;
                    default:
                        errorMessage = "Login failed. Please check your credentials.";
                        break;
                }
            }
        }
        setError(errorMessage);
        toast({
            title: "Login Failed",
            description: errorMessage,
            variant: "destructive"
        });
        // We might already be unsubscribed, but it's safe to call again.
        unsubscribe();
    });
  };

  // While checking auth state or if user is already logged in, show a loader.
  if (isUserLoading || user) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-8rem)] py-12">
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="text-center">
            <KoopLogo className="w-12 h-12 mx-auto text-primary" />
          <CardTitle className="text-2xl font-headline mt-4">Admin Portal</CardTitle>
          <CardDescription>Enter your credentials to manage sellers.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign In
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
