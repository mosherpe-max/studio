
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, PlusCircle, FileDown, Loader2 } from 'lucide-react';
import { getMenuBySellerId, MenuItem, dailySales, Seller, UserProfile } from '@/lib/placeholder-data';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import { format, parseISO } from 'date-fns';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { doc } from 'firebase/firestore';

const menuItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }),
  price: z.coerce.number().positive({ message: "Price must be a positive number." }),
  category: z.enum(['beer', 'cocktails', 'soft-drinks', 'snacks']),
});

type MenuItemWithStatus = MenuItem & { status: 'Available' | 'Unavailable' };

const categories: (MenuItem['category'] | 'all')[] = ['all', 'beer', 'cocktails', 'soft-drinks', 'snacks'];

export default function SellerAdminDashboard() {
  const { toast } = useToast();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => user && firestore ? doc(firestore, 'users', user.uid) : null, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const sellerRef = useMemoFirebase(() => userProfile && firestore ? doc(firestore, 'sellers', userProfile.sellerId) : null, [userProfile, firestore]);
  const { data: seller, isLoading: isSellerLoading } = useDoc<Seller>(sellerRef);

  const [menu, setMenu] = useState<MenuItemWithStatus[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemWithStatus | null>(null);
  const [filterCategory, setFilterCategory] = useState<MenuItem['category'] | 'all'>('all');

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/seller-admin/login');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
      if (seller) {
          const initialMenu = getMenuBySellerId(seller.id).map(item => ({ ...item, status: 'Available' as const }));
          setMenu(initialMenu);
      }
  }, [seller]);

  const form = useForm<z.infer<typeof menuItemSchema>>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      category: "snacks",
    },
  });

  function openEditDialog(item: MenuItemWithStatus) {
    setEditingItem(item);
    form.reset(item);
    setIsDialogOpen(true);
  }

  function openNewDialog() {
    setEditingItem(null);
    form.reset({
        name: "",
        description: "",
        price: 0,
        category: "snacks",
    });
    setIsDialogOpen(true);
  }

  function onSubmit(values: z.infer<typeof menuItemSchema>) {
    if (editingItem) {
        setMenu(prevMenu => prevMenu.map(item => item.id === editingItem.id ? { ...item, ...values, price: Number(values.price) } : item));
        toast({
            title: "Item Updated",
            description: `${values.name} has been updated.`,
        });
    } else {
        const newItem: MenuItemWithStatus = {
            id: `new-item-${Math.random()}`,
            ...values,
            price: Number(values.price),
            image: `https://picsum.photos/seed/${Math.random()}/200/200`,
            status: 'Available',
        };
        setMenu(prevMenu => [newItem, ...prevMenu]);
        toast({
            title: "Item Added",
            description: `${newItem.name} has been added to the menu.`,
        });
    }
    
    form.reset();
    setIsDialogOpen(false);
    setEditingItem(null);
  }

  function deleteItem(itemId: string) {
    setMenu(prevMenu => prevMenu.filter(item => item.id !== itemId));
    toast({
        title: "Item Deleted",
        description: "The menu item has been removed.",
        variant: "destructive"
    });
  }

  function toggleAvailability(itemId: string) {
    setMenu(prevMenu => prevMenu.map(item => {
        if (item.id === itemId) {
            const newStatus = item.status === 'Available' ? 'Unavailable' : 'Available';
            toast({
                title: `Item ${newStatus}`,
                description: `${item.name} is now ${newStatus.toLowerCase()}.`
            })
            return { ...item, status: newStatus };
        }
        return item;
    }));
  }

  function handleDownload(date: string) {
    const saleData = dailySales.find(sale => sale.date === date);
    if (!saleData) {
        toast({
            title: "Error",
            description: "Could not find sales data for that date.",
            variant: "destructive",
        });
        return;
    }

    const csvContent = [
        "Date,UserID,Transactions,Sales",
        `${saleData.date},${saleData.userId},${saleData.transactions},${saleData.sales.toFixed(2)}`
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `sales-report-${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
        title: "Download Started",
        description: `Your sales report for ${format(parseISO(date), "PPP")} is downloading.`,
    });
  }

  const filteredMenu = filterCategory === 'all' 
    ? menu 
    : menu.filter(item => item.category === filterCategory);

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
                  <CardHeader><CardTitle>Error</CardTitle></CardHeader>
                  <CardContent>
                      <p>Could not load your seller profile or assigned course. Please contact an administrator.</p>
                      <Button onClick={() => router.push('/seller-admin/login')} className="mt-4">Go to Login</Button>
                  </CardContent>
              </Card>
          </div>
      )
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold font-headline">{seller?.name} Dashboard</h1>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Menu Management</CardTitle>
          <CardDescription>Add, edit, or remove items from your course's menu.</CardDescription>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
                <div className="flex flex-wrap gap-2">
                    {categories.map(category => (
                        <Button
                            key={category}
                            variant={filterCategory === category ? 'default' : 'outline'}
                            onClick={() => setFilterCategory(category)}
                            className="capitalize"
                        >
                            {category.replace('-', ' ')}
                        </Button>
                    ))}
                </div>

                 <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={openNewDialog}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Menu Item
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                        <DialogTitle>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</DialogTitle>
                        <DialogDescription>
                            {editingItem ? 'Update the details for this menu item.' : "Fill out the details for the new menu item. Click save when you're done."}
                        </DialogDescription>
                        </DialogHeader>
                        <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
                            <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. Craft IPA" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="A refreshing local India Pale Ale." {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name="price"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Price</FormLabel>
                                <FormControl>
                                    <Input type="number" step="0.01" placeholder="8.50" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Category</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                    <SelectItem value="beer">Beer</SelectItem>
                                    <SelectItem value="cocktails">Cocktails</SelectItem>
                                    <SelectItem value="soft-drinks">Soft Drinks</SelectItem>
                                    <SelectItem value="snacks">Snacks</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <DialogFooter>
                            <Button type="submit">Save Item</Button>
                            </DialogFooter>
                        </form>
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMenu.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell><span className="capitalize">{item.category.replace('-', ' ')}</span></TableCell>
                  <TableCell>${item.price.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge className={item.status === 'Available' ? "bg-green-500 text-white" : "bg-gray-500 text-white"}>
                        {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditDialog(item)}>
                            Edit Item
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleAvailability(item.id)}>
                            {item.status === 'Available' ? 'Mark as Unavailable' : 'Mark as Available'}
                        </DropdownMenuItem>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600">
                                    Delete Item
                                </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the item
                                    and remove its data from our servers.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteItem(item.id)}>
                                    Continue
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Daily Sales Report</CardTitle>
          <CardDescription>
            A summary of sales activity for your course.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>User ID</TableHead>
                <TableHead>Transactions</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dailySales.map((sale) => (
                <TableRow key={sale.date}>
                  <TableCell className="font-medium">
                    {format(parseISO(sale.date), "PPP")}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs">{sale.userId}</code>
                  </TableCell>
                  <TableCell>{sale.transactions}</TableCell>
                  <TableCell>
                    ${sale.sales.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleDownload(sale.date)}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

    
