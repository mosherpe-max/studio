
"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getOrderById, Order, getSellerById, getMenuBySellerId } from '@/lib/placeholder-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderStatusBar } from '@/components/order-status-bar';
import { MapView } from '@/components/map';
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';

const statuses: Order['status'][] = ['Placed', 'In Progress', 'Out for Delivery', 'Delivered'];

export default function TrackOrderPage() {
    const params = useParams();
    const orderId = params.orderId as string;

    const [order, setOrder] = useState<Order | null>(null);

    useEffect(() => {
        const initialOrder = getOrderById(orderId);
        if (initialOrder) {
            setOrder(initialOrder);
        }
    }, [orderId]);

    useEffect(() => {
        if (!order || order.status === 'Delivered') return;

        const interval = setInterval(() => {
            setOrder(prevOrder => {
                if (!prevOrder) return null;
                const newDriverLat = prevOrder.driverLocation.lat + (prevOrder.buyerLocation.lat - prevOrder.driverLocation.lat) * 0.1;
                const newDriverLng = prevOrder.driverLocation.lng + (prevOrder.buyerLocation.lng - prevOrder.driverLocation.lng) * 0.1;

                const distance = Math.sqrt(Math.pow(newDriverLat - prevOrder.buyerLocation.lat, 2) + Math.pow(newDriverLng - prevOrder.buyerLocation.lng, 2));

                let newStatus = prevOrder.status;
                if (distance < 0.001) {
                    newStatus = 'Delivered';
                } else if (distance < 0.005) {
                    newStatus = 'Out for Delivery';
                }

                if (newStatus === 'Delivered') {
                    clearInterval(interval);
                }

                return {
                    ...prevOrder,
                    status: newStatus,
                    driverLocation: { lat: newDriverLat, lng: newDriverLng }
                };
            });
        }, 3000);

        return () => clearInterval(interval);
    }, [order]);
    

    if (!order) {
        // In a real app, you'd show a loading skeleton here
        return <div className="container mx-auto px-4 py-8">Loading...</div>;
    }

    const seller = getSellerById(order.sellerId);
    const menu = getMenuBySellerId(order.sellerId);

    const mapCenter = {
        lat: (order.buyerLocation.lat + order.driverLocation.lat) / 2,
        lng: (order.buyerLocation.lng + order.driverLocation.lng) / 2,
    };
    
    const markers = [
        { ...order.buyerLocation, type: 'buyer' as const },
        { ...order.driverLocation, type: 'driver' as const }
    ];

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold font-headline mb-4">Track Your Order</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Live Map</CardTitle>
                            <CardDescription>
                                The beverage cart is on its way!
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[480px] w-full rounded-lg overflow-hidden">
                                <MapView center={mapCenter} markers={markers} zoom={15} />
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1">
                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Order Status</CardTitle>
                             <CardDescription>
                                Order #{order.id}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <OrderStatusBar currentStatus={order.status} />
                            <Separator />
                            <div>
                                <h3 className="font-semibold mb-2">Order Details</h3>
                                {order.items.map(({itemId, quantity}) => {
                                    const menuItem = menu.find(i => i.id === itemId);
                                    if (!menuItem) return null;
                                    return (
                                        <div key={itemId} className="flex justify-between text-sm">
                                            <p>{menuItem.name} <span className="text-muted-foreground">x{quantity}</span></p>
                                            <p>${(menuItem.price * quantity).toFixed(2)}</p>
                                        </div>
                                    )
                                })}
                                <Separator className="my-2" />
                                <div className="flex justify-between font-bold">
                                    <p>Total</p>
                                    <p>${order.total.toFixed(2)}</p>
                                </div>
                            </div>
                            <Separator />
                             <div>
                                <h3 className="font-semibold mb-1">Estimated Arrival</h3>
                                <p className="text-primary font-bold text-lg">
                                    {order.status === 'Delivered' ? 'Delivered!' : 'Approx. 5-10 minutes'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Ordered {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
