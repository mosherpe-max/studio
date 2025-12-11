
"use client";

import Link from "next/link";
import { Menu, X, LogOut } from "lucide-react";
import { useState } from "react";
import { KoopLogo } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth, useUser } from "@/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { Skeleton } from "../ui/skeleton";

const navLinks = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/sellers/1/menu", label: "Demo Menu" },
];

const adminLinks = [
  { href: "/driver/login", label: "Driver" },
  { href: "/seller-admin/login", label: "Seller" },
  { href: "/admin/login", label: "Admin" },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      if(auth) {
        await signOut(auth);
      }
      // After signing out, redirect to the homepage.
      router.push('/');
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  const AuthNav = () => {
    if (isUserLoading) {
      return <Skeleton className="h-9 w-24" />;
    }
    if (user) {
      return (
        <div className="flex items-center gap-2">
           <span className="text-sm text-muted-foreground hidden sm:inline">
            {user.email}
          </span>
          <Button variant="ghost" onClick={handleSignOut} size="icon" aria-label="Sign out">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      );
    }
    return (
      <nav className="hidden md:flex items-center gap-2">
        {adminLinks.map((link) => (
          <Button key={link.href} variant="ghost" asChild>
            <Link href={link.href}>{link.label}</Link>
          </Button>
        ))}
        <Button asChild style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' }}>
          <Link href="/sellers/1/menu">Get Started</Link>
        </Button>
      </nav>
    );
  };


  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <div className="mr-4 hidden md:flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <KoopLogo className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block font-headline">
              Koop
            </span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground/80 text-foreground/60"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Mobile Menu */}
        <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="pr-0">
            <Link href="/" className="mr-6 flex items-center space-x-2">
              <KoopLogo className="h-6 w-6 text-primary" />
              <span className="font-bold sm:inline-block font-headline">
                Koop
              </span>
            </Link>
            <div className="my-4 h-px w-full bg-border" />
            <div className="flex flex-col space-y-3">
              {[...navLinks, ...adminLinks].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
             {user && (
              <>
                <div className="my-4 h-px w-full bg-border" />
                <div className="flex flex-col space-y-3">
                  <span className="px-4 text-sm text-muted-foreground">{user.email}</span>
                  <Button variant="ghost" onClick={() => { handleSignOut(); setIsMenuOpen(false); }} className="justify-start">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </Button>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
        
        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="w-full flex-1 md:w-auto md:flex-none">
            {/* Can add a search bar here if needed */}
          </div>
          <AuthNav />
        </div>
      </div>
    </header>
  );
}
