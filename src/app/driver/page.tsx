
"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { MapView } from '@/components/map';
import { orders as mockOrders, getMenuBySellerId, Seller } from '@/lib/placeholder-data';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, CheckCircle, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { doc } from 'firebase/firestore';

const OrderTime = ({ createdAt }: { createdAt: string }) => {
    const [relativeTime, setRelativeTime] = useState('');

    useEffect(() => {
        const calculateRelativeTime = () => {
            setRelativeTime(formatDistanceToNow(new Date(createdAt), { addSuffix: true }));
        };
        
        calculateRelativeTime();
        const intervalId = setInterval(calculateRelativeTime, 60000);

        return () => clearInterval(intervalId);
    }, [createdAt]);

    if (!relativeTime) {
        return null;
    }

    return (
        <span className="text-sm font-normal text-muted-foreground">
            {relativeTime}
        </span>
    );
};

export default function DriverDashboard() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const [isActive, setIsActive] = useState(true);
    const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);

    const userProfileRef = useMemoFirebase(() => user && firestore ? doc(firestore, 'users', user.uid) : null, [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

    const sellerRef = useMemoFirebase(() => userProfile && firestore ? doc(firestore, 'sellers', userProfile.sellerId) : null, [userProfile, firestore]);
    const { data: seller, isLoading: isSellerLoading } = useDoc<Seller>(sellerRef);

    // In a real app, orders would be fetched based on the logged-in driver's assigned course.
    const orders = useMemo(() => {
        if (!seller) return [];
        return mockOrders.filter(o => o.sellerId === seller.id && o.status !== 'Delivered');
    }, [seller]);

    useEffect(() => {
        if (!isUserLoading && !user) {
          router.push('/driver/login');
        }
      }, [user, isUserLoading, router]);

    const fetchDriverLocation = useCallback(() => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setDriverLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
            },
            (error) => {
                console.error("Error getting driver's location:", error);
                if (seller) {
                    setDriverLocation({ lat: seller.location.lat, lng: seller.location.lng });
                }
            }
        );
    }, [seller]);

    useEffect(() => {
        fetchDriverLocation();
        const intervalId = setInterval(fetchDriverLocation, 30000); // Refresh every 30 seconds
        return () => clearInterval(intervalId);
    }, [fetchDriverLocation]);
    
    const buyerLocations = orders.map(o => ({...o.buyerLocation, type: 'buyer' as const}));
    const allMarkers = driverLocation ? [{ ...driverLocation, type: 'driver' as const }, ...buyerLocations] : buyerLocations;
    const mapCenter = driverLocation;

    if (isUserLoading || isProfileLoading || isSellerLoading) {
        return (
          <div className="flex h-[calc(100vh-10rem)] items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-4">Loading Dashboard...</p>
          </div>
        );
    }
    
    if (!userProfile || !seller) {
        return (
            <div className="container mx-auto px-4 py-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>Could not load your driver profile or assigned course. Please contact an administrator.</p>
                        <Button onClick={() => router.push('/driver/login')} className="mt-4">Go to Login</Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Driver Dashboard</h1>
                    <p className="text-lg text-muted-foreground">{seller.name}</p>
                </div>
                <div className="flex items-center space-x-2">
                    <Switch id="active-status" checked={isActive} onCheckedChange={setIsActive} />
                    <Label htmlFor="active-status" className="text-lg">{isActive ? 'Active' : 'Inactive'}</Label>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card className="shadow-lg h-full">
                         <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Order Locations</CardTitle>
                            <Button asChild variant="secondary" size="sm">
                                <a href="#active-orders">View {orders.length} Active Orders</a>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[480px] w-full rounded-lg overflow-hidden">
                                {mapCenter ? (
                                    <MapView center={mapCenter} markers={allMarkers} zoom={14} />
                                ) : (
                                    <div className="w-full h-full bg-muted rounded-lg flex flex-col items-center justify-center text-center p-4 relative">
                                        <p className="font-semibold z-10">Fetching your location...</p>
                                        <Skeleton className="w-full h-full absolute inset-0" />
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-1" id="active-orders">
                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Active Orders ({orders.length})</CardTitle>
                            <CardDescription>Orders waiting for delivery.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 max-h-[600px] overflow-y-auto">
                           {orders.length > 0 ? orders.map(order => {
                               const menu = getMenuBySellerId(order.sellerId);
                               return (
                                <Card key={order.id} className="bg-secondary">
                                    <CardHeader>
                                        <CardTitle className="text-base flex justify-between">
                                            Order #{order.id}
                                            <OrderTime createdAt={order.createdAt} />
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-1 text-sm">
                                            {order.items.map(({ itemId, quantity }) => {
                                                const item = menu.find(i => i.id === itemId);
                                                return <p key={itemId}>{item?.name} x{quantity}</p>
                                            })}
                                        </div>
                                        <Separator className="my-3"/>
                                        <div className="flex flex-col gap-3">
                                            <Button size="sm" variant="outline" className="justify-start">
                                                <MapPin className="mr-2 h-4 w-4"/>
                                                Navigate to Location
                                            </Button>
                                            <Button size="sm" className="w-full">
                                                <CheckCircle className="mr-2 h-4 w-4"/>
                                                Mark as Delivered
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                               );
                           }) : (
                               <p className="text-muted-foreground text-center py-16">No active orders.</p>
                           )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
