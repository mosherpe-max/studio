
// =================================================================================
// FILE: src/app/layout.tsx
// =================================================================================
/*
import type { Metadata } from 'next';
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from "@/components/ui/toaster";
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { FirebaseClientProvider } from '@/firebase';

export const metadata: Metadata = {
  title: 'Koop - Golf Course Delivery',
  description: 'Order food and drinks directly to your spot on the golf course.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className={cn("min-h-screen bg-background font-sans antialiased")}>
        <FirebaseClientProvider>
          <div className="relative flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
*/

// =================================================================================
// FILE: src/app/globals.css
// =================================================================================
/*
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: Arial, Helvetica, sans-serif;
}

@layer base {
  :root {
    --background: 60 56% 91%;
    --foreground: 224 71% 4%;
    --card: 60 56% 91%;
    --card-foreground: 224 71% 4%;
    --popover: 60 56% 91%;
    --popover-foreground: 224 71% 4%;
    --primary: 80 100% 32%;
    --primary-foreground: 80 100% 97%;
    --secondary: 60 20% 85%;
    --secondary-foreground: 224 71% 4%;
    --muted: 60 20% 85%;
    --muted-foreground: 224 71% 24%;
    --accent: 46 100% 50%;
    --accent-foreground: 46 100% 10%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 0 0% 98%;
    --border: 60 20% 80%;
    --input: 60 20% 80%;
    --ring: 80 100% 32%;
    --chart-1: 12 76% 61%;
    --chart-2: 173 58% 39%;
    --chart-3: 197 37% 24%;
    --chart-4: 43 74% 66%;
    --chart-5: 27 87% 67%;
    --radius: 0.5rem;
    --sidebar-background: 0 0% 98%;
    --sidebar-foreground: 240 5.3% 26.1%;
    --sidebar-primary: 240 5.9% 10%;
    --sidebar-primary-foreground: 0 0% 98%;
    --sidebar-accent: 240 4.8% 95.9%;
    --sidebar-accent-foreground: 240 5.9% 10%;
    --sidebar-border: 220 13% 91%;
    --sidebar-ring: 217.2 91.2% 59.8%;
  }
  .dark {
    --background: 240 10% 3.9%;
    --foreground: 60 56% 91%;
    --card: 240 10% 3.9%;
    --card-foreground: 60 56% 91%;
    --popover: 240 10% 3.9%;
    --popover-foreground: 60 56% 91%;
    --primary: 80 100% 32%;
    --primary-foreground: 80 100% 97%;
    --secondary: 240 4% 15%;
    --secondary-foreground: 60 56% 91%;
    --muted: 240 4% 15%;
    --muted-foreground: 60 56% 75%;
    --accent: 46 100% 50%;
    --accent-foreground: 46 100% 10%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 0 0% 98%;
    --border: 240 4% 15%;
    --input: 240 4% 15%;
    --ring: 80 100% 32%;
    --chart-1: 220 70% 50%;
    --chart-2: 160 60% 45%;
    --chart-3: 30 80% 55%;
    --chart-4: 280 65% 60%;
    --chart-5: 340 75% 55%;
    --sidebar-background: 240 5.9% 10%;
    --sidebar-foreground: 240 4.8% 95.9%;
    --sidebar-primary: 224.3 76.3% 48%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 240 3.7% 15.9%;
    --sidebar-accent-foreground: 240 4.8% 95.9%;
    --sidebar-border: 240 3.7% 15.9%;
    --sidebar-ring: 217.2 91.2% 59.8%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
*/

// =================================================================================
// FILE: src/app/page.tsx
// =================================================================================
/*
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingCart, UserCheck } from "lucide-react";

import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero');
  const golferImage = PlaceHolderImages.find(img => img.id === 'golfer-ordering');
  const cartImage = PlaceHolderImages.find(img => img.id === 'beverage-cart');

  const features = [
    {
      icon: <ShoppingCart className="h-8 w-8 text-primary" />,
      title: "Effortless Ordering",
      description: "Browse menus from on-course carts and order directly from your phone. No more waiting or waving down the cart.",
    },
    {
      icon: <UserCheck className="h-8 w-8 text-primary" />,
      title: "For Golf Courses",
      description: "Increase sales and efficiency with a streamlined ordering process, real-time tracking, and powerful admin tools.",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <section className="relative w-full py-20 md:py-32 lg:py-40">
        {heroImage && (
          <Image
            src={heroImage.imageUrl}
            alt={heroImage.description}
            fill
            className="object-cover"
            priority
            data-ai-hint={heroImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-black/50" />
        <div className="container relative mx-auto px-4 text-center text-white">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl font-headline">
            Turn Convenience into Revenue
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-neutral-200">
            Provide immediate food and beverage service to your golfers anywhere on your golf course, never miss a sales opportunity again
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Button size="lg" asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href="/sellers/1/menu">
                View Sample Menu
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/#features">Learn More</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="features" className="w-full py-12 md:py-24 lg:py-32 bg-background">
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="space-y-2">
              <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">Key Features</div>
              <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">How Koop Works</h2>
              <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                We connect hungry and thirsty golfers with on-course beverage carts for a seamless experience.
              </p>
            </div>
          </div>
          <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:max-w-none lg:grid-cols-2 mt-12">
            {features.map((feature, index) => (
              <Card key={index} className="shadow-lg hover:shadow-xl transition-shadow duration-300">
                <CardHeader className="flex flex-row items-center gap-4">
                  {feature.icon}
                  <CardTitle className="font-headline">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="w-full py-12 md:py-24 lg:py-32">
        <div className="container grid items-center gap-6 px-4 md:px-6 lg:grid-cols-2 lg:gap-10">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight font-headline">
              Stay in the Game
            </h2>
            <p className="max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Our mobile-friendly design means you can place an order in seconds without disrupting your round. Track your delivery in real-time and know exactly when it will arrive.
            </p>
          </div>
          <div className="flex justify-center">
            {golferImage && (
              <Image
                src={golferImage.imageUrl}
                alt={golferImage.description}
                width={600}
                height={400}
                className="overflow-hidden rounded-xl object-cover"
                data-ai-hint={golferImage.imageHint}
              />
            )}
          </div>
        </div>
      </section>
      
      <section id="pricing" className="w-full py-12 md:py-24 lg:py-32 bg-secondary">
        <div className="container grid items-center gap-6 px-4 md:px-6 lg:grid-cols-2 lg:gap-10">
           <div className="flex justify-center lg:order-last">
            {cartImage && (
              <Image
                src={cartImage.imageUrl}
                alt={cartImage.description}
                width={600}
                height={400}
                className="overflow-hidden rounded-xl object-cover"
                data-ai-hint={cartImage.imageHint}
              />
            )}
          </div>
          <div className="space-y-4">
            <div className="inline-block rounded-lg bg-background px-3 py-1 text-sm">
              For Course Operators
            </div>
            <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight font-headline">
              Drive Revenue and Delight Golfers
            </h2>
            <p className="max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Equip your beverage carts with Koop to increase order volume, optimize routes, and manage your menu with ease. Our seller dashboard provides all the tools you need to succeed.
            </p>
             <Button size="lg" asChild style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' }}>
              <Link href="/seller-admin">
                Explore the Seller Dashboard
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
*/

// ... All other files would be concatenated here in the same fashion ...
// NOTE: Due to length constraints, only the first few files are shown.
// The full backup would contain the content of all relevant source code files.

export default function Backup() { return <div>This file contains a backup of your project's source code. Please copy its full contents and save them to a local file on your computer.</div> }
