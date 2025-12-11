
"use client";

import Link from 'next/link';
import { getMenuBySellerId, getSellerById, MenuItem } from '@/lib/placeholder-data';
import { notFound, useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Beer, Cookie, CupSoda, GlassWater, ShoppingCart } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { QuantitySelector } from '@/components/quantity-selector';
import { useState } from 'react';
import { cn } from '@/lib/utils';

// Note: This is a simplified client component to manage cart state.
// In a real app, this would be handled by a global state manager (e.g., Context, Zustand, Redux).

const categoryIcons = {
  beer: <Beer className="h-5 w-5" />,
  snacks: <Cookie className="h-5 w-5" />,
  'soft-drinks': <CupSoda className="h-5 w-5" />,
  cocktails: <GlassWater className="h-5 w-5" />,
};

interface CartItem {
    item: MenuItem;
    quantity: number;
}

const CATEGORY_ORDER: MenuItem['category'][] = ['beer', 'cocktails', 'soft-drinks', 'snacks'];

function MenuPage() {
  const params = useParams();
  const sellerId = params.sellerId as string;
  const seller = getSellerById(sellerId);
  const menu = getMenuBySellerId(sellerId);
  
  const availableCategories = Array.from(new Set(menu.map(item => item.category)));
  const sortedCategories = CATEGORY_ORDER.filter(category => availableCategories.includes(category));

  const getDefaultCategory = () => {
    if (availableCategories.length === 0) return '';
    if (availableCategories.includes('beer')) {
      return 'beer';
    }
    return sortedCategories[0];
  }

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(getDefaultCategory());

  if (!seller) {
    notFound();
  }

  const handleQuantityChange = (item: MenuItem, quantity: number) => {
    setCart(prevCart => {
        const existingItemIndex = prevCart.findIndex(cartItem => cartItem.item.id === item.id);
        if (existingItemIndex > -1) {
            if (quantity === 0) {
                return prevCart.filter(cartItem => cartItem.item.id !== item.id);
            }
            const updatedCart = [...prevCart];
            updatedCart[existingItemIndex].quantity = quantity;
            return updatedCart;
        } else if (quantity > 0) {
            return [...prevCart, { item, quantity }];
        }
        return prevCart;
    });
  };

  const cartTotal = cart.reduce((total, cartItem) => total + cartItem.item.price * cartItem.quantity, 0);
  const totalItems = cart.reduce((total, cartItem) => total + cartItem.quantity, 0);

  const filteredMenu = menu.filter(item => item.category === selectedCategory);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
            <h1 className="text-3xl font-bold font-headline mb-2">{seller.name}</h1>
            <p className="text-muted-foreground mb-6">Order snacks and drinks, delivered right to your spot on the course.</p>
            
            <div className="flex flex-wrap gap-2 mb-6">
                {sortedCategories.map(category => (
                    <Button
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        onClick={() => setSelectedCategory(category)}
                        className="capitalize"
                    >
                        {category.replace('-', ' ')}
                    </Button>
                ))}
            </div>

            <div className="grid gap-6">
                {filteredMenu.map(item => (
                <Card key={item.id} className="flex flex-col sm:flex-row items-start overflow-hidden shadow-sm">
                    <div className="p-4 flex flex-col justify-between flex-grow w-full">
                        <div>
                            <div className="flex justify-between items-start">
                                <CardTitle className="text-lg font-headline">{item.name}</CardTitle>
                                <Badge variant="secondary" className="flex items-center gap-1">
                                    {categoryIcons[item.category]}
                                    <span className="capitalize">{item.category.replace('-', ' ')}</span>
                                </Badge>
                            </div>
                            <CardDescription className="mt-1">{item.description}</CardDescription>
                        </div>
                        <div className="flex justify-between items-center mt-4">
                            <p className="text-lg font-semibold text-primary">
                                ${item.price.toFixed(2)}
                            </p>
                            <QuantitySelector 
                                onQuantityChange={(quantity) => handleQuantityChange(item, quantity)} 
                                initialQuantity={cart.find(c => c.item.id === item.id)?.quantity || 0}
                            />
                        </div>
                    </div>
                </Card>
                ))}
            </div>
        </div>

        <div className="lg:col-span-1">
            <Card className="sticky top-24 shadow-lg">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-headline">
                        <ShoppingCart className="h-6 w-6 text-primary"/>
                        Your Order
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {cart.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">Your cart is empty.</p>
                    ) : (
                        <div className="space-y-4">
                            {cart.map(cartItem => (
                                <div key={cartItem.item.id} className="flex justify-between items-center text-sm">
                                    <div>
                                        <p className="font-medium">{cartItem.item.name}</p>
                                        <p className="text-muted-foreground">x{cartItem.quantity}</p>
                                    </div>
                                    <p className="font-medium">${(cartItem.item.price * cartItem.quantity).toFixed(2)}</p>
                                </div>
                            ))}
                            <Separator />
                             <div className="flex justify-between font-bold text-lg">
                                <span>Total</span>
                                <span>${cartTotal.toFixed(2)}</span>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <Button 
                        className="w-full" 
                        size="lg"
                        disabled={cart.length === 0}
                        asChild
                    >
                       <Link href="/order-summary">Checkout ({totalItems} items)</Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
      </div>
    </div>
  );
}

export default MenuPage;
