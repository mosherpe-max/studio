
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
    sellerId: string;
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

export type UserRole = 'Driver' | 'Seller';

export interface UserProfile {
  uid: string;
  email: string;
  courseId: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  status: 'active' | 'inactive';
}


export const sellers: Seller[] = [
  {
    id: '1',
    name: 'Demo Course 1',
    location: { lat: 36.58, lng: -121.94 },
    status: 'active',
  },
  {
    id: '2',
    name: 'Pebble Beach',
    location: { lat: 36.58, lng: -121.94 },
    status: 'active',
  },
];

export const menus: Record<string, MenuItem[]> = {
  '1': [
    { id: 'an-item-1', name: 'Pimento Cheese Sandwich', description: 'A Masters tradition.', price: 1.50, category: 'snacks', image: 'https://picsum.photos/seed/snack2/200/200' },
    { id: 'an-item-2', name: 'Sweet Tea', description: 'Freshly brewed and perfectly sweet.', price: 2.00, category: 'soft-drinks', image: 'https://picsum.photos/seed/drink2/200/200' },
    { id: 'an-item-3', name: 'Import Beer', description: 'Choice of popular imported lagers.', price: 5.00, category: 'beer', image: 'https://picsum.photos/seed/beer3/200/200' },
    { id: 'an-item-4', name: 'Classic Domestic Beer', description: 'A crisp, light, and refreshing American lager.', price: 4.00, category: 'beer', image: 'https://picsum.photos/seed/beer1/200/200' },
    { id: 'an-item-5', name: 'Craft IPA', description: 'A hoppy and aromatic India Pale Ale from a local brewery.', price: 6.50, category: 'beer', image: 'https://picsum.photos/seed/beer2/200/200' },
    { id: 'an-item-6', name: 'Georgia Peach Ice Cream Sandwich', description: 'A local favorite.', price: 2.00, category: 'snacks', image: 'https://picsum.photos/seed/snack3/200/200' },
    { id: 'an-item-7', name: 'Transfusion', description: 'A classic golf course cocktail with vodka, grape juice, and ginger ale.', price: 8.00, category: 'cocktails', image: 'https://picsum.photos/seed/cocktail1/200/200' },
  ],
  '2': [
    { id: 'an-item-1', name: 'Pimento Cheese Sandwich', description: 'A Masters tradition.', price: 1.50, category: 'snacks', image: 'https://picsum.photos/seed/snack2/200/200' },
    { id: 'an-item-2', name: 'Sweet Tea', description: 'Freshly brewed and perfectly sweet.', price: 2.00, category: 'soft-drinks', image: 'https://picsum.photos/seed/drink2/200/200' },
    { id: 'an-item-3', name: 'Import Beer', description: 'Choice of popular imported lagers.', price: 5.00, category: 'beer', image: 'https://picsum.photos/seed/beer3/200/200' },
    { id: 'an-item-4', 'name': 'Classic Domestic Beer', description: 'A crisp, light, and refreshing American lager.', price: 4.00, category: 'beer', image: 'https://picsum.photos/seed/beer1/200/200' },
    { id: 'an-item-5', 'name': 'Craft IPA', 'description': 'A hoppy and aromatic India Pale Ale from a local brewery.', price: 6.50, category: 'beer', image: 'https://picsum.photos/seed/beer2/200/200' },
    { id: 'an-item-6', name: 'Georgia Peach Ice Cream Sandwich', description: 'A local favorite.', price: 2.00, category: 'snacks', image: 'https://picsum.photos/seed/snack3/200/200' },
  ]
};

export const orders: Order[] = [
    {
        id: 'order-123',
        sellerId: '2',
        buyerLocation: { lat: 36.575, lng: -121.948 },
        status: 'In Progress',
        items: [
            { itemId: 'an-item-3', quantity: 2 },
            { itemId: 'an-item-1', quantity: 1 },
        ],
        driverLocation: { lat: 36.58, lng: -121.94 },
        total: 12.42,
        createdAt: new Date().toISOString(),
    }
];

export const dailySales: DailySale[] = [
    { date: '2024-07-28', userId: 'seller-admin', transactions: 15, sales: 450.75 },
    { date: '2024-07-27', userId: 'seller-admin', transactions: 12, sales: 320.50 },
    { date: '2024-07-26', userId: 'seller-admin', transactions: 18, sales: 510.00 },
    { date: '2024-07-25', userId: 'seller-admin', transactions: 10, sales: 280.25 },
    { date: '2024-07-24', userId: 'seller-admin', transactions: 20, sales: 620.00 },
];

export const getMenuBySellerId = (sellerId: string): MenuItem[] => {
  return menus[sellerId] || [];
}

export const getOrderById = (orderId: string): Order | undefined => {
  return orders.find(o => o.id === orderId);
}

export const getSellerById = (sellerId: string): Seller | undefined => {
  return sellers.find(s => s.id === sellerId);
}
