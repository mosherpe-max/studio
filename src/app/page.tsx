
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
              <Link href="/sellers/2/menu">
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
