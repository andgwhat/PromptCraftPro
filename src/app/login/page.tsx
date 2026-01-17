'use client';

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Logo } from "@/components/icons"
import { useAuth, useUser } from "@/firebase"
import { GoogleAuthProvider, signInWithRedirect, getRedirectResult } from "firebase/auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import Link from "next/link";
import { LoginForm } from "@/components/app/login-form";
import { useToast } from "@/hooks/use-toast";

function SocialIcon({ children }: { children: React.ReactNode }) {
    return <div className="w-5 h-5">{children}</div>;
}

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    // This effect runs once on mount to check for a redirect result.
    // The main user state is handled by the onAuthStateChanged listener in the Firebase provider.
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          // A user signed in via redirect.
          // The onAuthStateChanged listener will soon update the user state,
          // which will trigger the redirect to the main page.
          toast({
            title: "Signed in!",
            description: "You have been successfully signed in.",
          });
        }
        // If result is null, it means the user just landed on the page without
        // coming from a Google sign-in redirect.
      })
      .catch((error) => {
        console.error("Google sign in error", error);
        toast({
          variant: "destructive",
          title: "Sign in failed",
          description: "Could not sign in with Google. Please try again.",
        });
      });
  }, [auth, toast]);


  const handleGoogleSignIn = () => {
    const provider = new GoogleAuthProvider();
    signInWithRedirect(auth, provider);
  };

  const handleGuestSignIn = () => {
    router.push('/');
  };

  if (isUserLoading || (!isUserLoading && user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
                <Logo className="w-12 h-12 text-primary" />
            </div>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>
                Sign in to your account to continue.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="grid gap-4">
              <LoginForm />
              <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                      Or
                      </span>
                  </div>
              </div>
              <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
                  <SocialIcon>
                      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Google</title><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.02 1.02-2.62 1.9-4.73 1.9-4.27 0-7.75-3.5-7.75-7.75s3.48-7.75 7.75-7.75c2.43 0 3.86.95 4.73 1.8l2.75-2.75C19.74 3.94 17.17 2.4 12.48 2.4c-6.19 0-11.2 5.01-11.2 11.2s5.01 11.2 11.2 11.2c6.62 0 10.92-4.65 10.92-11.2 0-.76-.07-1.5-.19-2.22h-10.7z"/></svg>
                  </SocialIcon>
                  <span className="ml-2">Sign in with Google</span>
              </Button>
              <Button variant="secondary" className="w-full" onClick={handleGuestSignIn}>
                Continue as Guest
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
                Don&apos;t have an account?{" "}
                <Link href="/register" className="underline">
                  Sign up
                </Link>
            </div>
        </CardContent>
      </Card>
    </div>
  )
}
