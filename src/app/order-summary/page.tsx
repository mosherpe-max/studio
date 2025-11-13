import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getMenuBySellerId } from '@/lib/placeholder-data';
import { ArrowLeft, CreditCard } from 'lucide-react';

// This is a mock implementation. In a real app, cart data would come from a state manager.
const MOCK_CART = [
  { itemId: 'pb-item-1', quantity: 2 },
  { itemId: 'pb-item-3', quantity: 1 },
];
const MOCK_SELLER_ID = 'pebble-beach';

export default function OrderSummaryPage() {
  const menu = getMenuBySellerId(MOCK_SELLER_ID);
  const cartItems = MOCK_CART.map(cartItem => {
    const menuItem = menu.find(item => item.id === cartItem.itemId);
    return { ...menuItem!, quantity: cartItem.quantity };
  });

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const taxes = subtotal * 0.08; // 8% tax
  const total = subtotal + taxes;

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" asChild>
            <Link href={`/sellers/${MOCK_SELLER_ID}/menu`}>
                <ArrowLeft className="h-4 w-4" />
            </Link>
        </Button>
        <h1 className="text-3xl font-bold font-headline">Review Your Order</h1>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <CardDescription>From: Pebble Beach Golf Links</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {cartItems.map(item => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={64}
                    height={64}
                    className="rounded-md object-cover"
                    data-ai-hint="food drink"
                  />
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.quantity} x ${item.price.toFixed(2)}
                    </p>
                  </div>
                </div>
                <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            ))}
          </div>
          <Separator className="my-6" />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <p className="text-muted-foreground">Subtotal</p>
              <p>${subtotal.toFixed(2)}</p>
            </div>
            <div className="flex justify-between">
              <p className="text-muted-foreground">Taxes & Fees</p>
              <p>${taxes.toFixed(2)}</p>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between font-bold text-lg">
              <p>Total</p>
              <p>${total.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button size="lg" className="w-full" asChild>
            <Link href="/orders/order-123/track">
              <CreditCard className="mr-2 h-5 w-5" />
              Confirm & Pay
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
