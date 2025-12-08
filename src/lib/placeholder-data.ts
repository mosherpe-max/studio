
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'beer' | 'cocktails' | 'soft-drinks' | 'snacks';
  image: string;
}

export interface Seller {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  status: 'active' | 'inactive';
}

export interface Order {
    id: string;
    sellerId: number;
    buyerLocation: { lat: number; lng: number };
    status: 'Placed' | 'In Progress' | 'Out for Delivery' | 'Delivered';
    items: {
      itemId: string;
      quantity: number;
    }[];
    driverLocation: { lat: number; lng: number };
    total: number;
    createdAt: string;
}

export interface DailySale {
  date: string;
  userId: string;
  transactions: number;
  sales: number;
}

export interface User {
  id: string;
  courseId: string;
  role: 'Driver' | 'Seller';
  firstName: string;
  lastName: string;
  status: 'active' | 'inactive';
}

export const sellers: Seller[] = [
  {
    id: '1',
    name: 'Pebble Beach Golf Links',
    location: { lat: 36.5683, lng: -121.9496 },
    status: 'active',
  },
  {
    id: '2',
    name: 'Augusta National Golf Club',
    location: { lat: 33.5023, lng: -82.0225 },
    status: 'active',
  },
];

export const menus: Record<string, MenuItem[]> = {
  '1': [
    { id: 'pb-item-1', name: 'Craft IPA', description: 'A refreshing local India Pale Ale.', price: 8.50, category: 'beer', image: 'https://picsum.photos/seed/beer1/200/200' },
    { id: 'pb-item-6', name: 'Transfusion', description: 'A classic golf course cocktail with vodka, grape juice, and ginger ale.', price: 12.00, category: 'cocktails', image: 'https://picsum.photos/seed/cocktail1/200/200' },
    { id: 'pb-item-2', name: 'Classic Hot Dog', description: 'All-beef frank served with your choice of toppings.', price: 6.00, category: 'snacks', image: 'https://picsum.photos/seed/hotdog1/200/200' },
    { id: 'pb-item-3', name: 'Gatorade', description: 'Cool Blue or Fruit Punch.', price: 4.00, category: 'soft-drinks', image: 'https://picsum.photos/seed/drink1/200/200' },
    { id: 'pb-item-4', name: 'Pretzel Twists', description: 'Salty, crunchy, and satisfying.', price: 3.00, category: 'snacks', image: 'https://picsum.photos/seed/snack1/200/200' },
    { id: 'pb-item-5', name: 'Domestic Lager', description: 'A light, crisp, and easy-drinking beer.', price: 7.00, category: 'beer', image: 'https://picsum.photos/seed/beer2/200/200' },
  ],
  '2': [
    { id: 'an-item-1', name: 'Pimento Cheese Sandwich', description: 'A Masters tradition.', price: 1.50, category: 'snacks', image: 'https://picsum.photos/seed/snack2/200/200' },
    { id: 'an-item-2', name: 'Sweet Tea', description: 'Freshly brewed and perfectly sweet.', price: 2.00, category: 'soft-drinks', image: 'https://picsum.photos/seed/drink2/200/200' },
    { id: 'an-item-3', name: 'Import Beer', description: 'Choice of popular imported lagers.', price: 5.00, category: 'beer', image: 'https://picsum.photos/seed/beer3/200/200' },
    { id: 'an-item-4', name: 'Georgia Peach Ice Cream Sandwich', description: 'A local favorite.', price: 2.00, category: 'snacks', image: 'https://picsum.photos/seed/snack3/200/200' },
  ]
};

export const orders: Order[] = [
  {
    id: 'order-123',
    sellerId: 1,
    buyerLocation: { lat: 36.571, lng: -121.952 },
    status: 'In Progress',
    items: [
      { itemId: 'pb-item-1', quantity: 2 },
      { itemId: 'pb-item-2', quantity: 1 }
    ],
    driverLocation: { lat: 36.569, lng: -121.950 },
    total: 23.00,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString()
  },
  {
    id: 'order-456',
    sellerId: 1,
    buyerLocation: { lat: 36.578, lng: -121.948 },
    status: 'Placed',
    items: [
      { itemId: 'pb-item-3', quantity: 4 }
    ],
    driverLocation: { lat: 36.569, lng: -121.950 },
    total: 16.00,
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString()
  }
];

export const dailySales: DailySale[] = [
    { date: '2024-07-28', userId: 'seller-admin', transactions: 15, sales: 450.75 },
    { date: '2024-07-27', userId: 'seller-admin', transactions: 12, sales: 320.50 },
    { date: '2024-07-26', userId: 'seller-admin', transactions: 18, sales: 510.00 },
    { date: '2024-07-25', userId: 'seller-admin', transactions: 10, sales: 280.25 },
    { date: '2024-07-24', userId: 'seller-admin', transactions: 20, sales: 620.00 },
];

export const users: User[] = [
    { id: 'driver@pebble.com', courseId: '1', role: 'Driver', firstName: 'John', lastName: 'Driver', status: 'active' },
    { id: 'seller@pebble.com', courseId: '1', role: 'Seller', firstName: 'Jane', lastName: 'Seller', status: 'active' },
    { id: 'driver@augusta.com', courseId: '2', role: 'Driver', firstName: 'Jim', lastName: 'Driver', status: 'inactive' },
];

export const getMenuBySellerId = (sellerId: number | string): MenuItem[] => {
  return menus[String(sellerId)] || [];
}

export const getOrderById = (orderId: string): Order | undefined => {
  return orders.find(o => o.id === orderId);
}

export const getSellerById = (sellerId: number | string): Seller | undefined => {
  return sellers.find(s => s.id === String(sellerId));
}
