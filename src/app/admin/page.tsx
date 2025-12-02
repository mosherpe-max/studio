"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import { sellers as initialSellers, Seller } from '@/lib/placeholder-data';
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const sellerSchema = z.object({
  name: z.string().min(2, { message: "Course name must be at least 2 characters." }),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

export default function AdminDashboard() {
  const { toast } = useToast();
  const [sellers, setSellers] = useState<Seller[]>(initialSellers);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null);

  const form = useForm<z.infer<typeof sellerSchema>>({
    resolver: zodResolver(sellerSchema),
    defaultValues: {
      name: "",
      lat: 0,
      lng: 0,
    },
  });

  function openEditDialog(seller: Seller) {
    setEditingSeller(seller);
    form.reset({
      name: seller.name,
      lat: seller.location.lat,
      lng: seller.location.lng,
    });
    setIsDialogOpen(true);
  }

  function openNewDialog() {
    setEditingSeller(null);
    form.reset({
      name: "",
      lat: 0,
      lng: 0,
    });
    setIsDialogOpen(true);
  }


  function onSubmit(values: z.infer<typeof sellerSchema>) {
    if (editingSeller) {
      setSellers(prevSellers => prevSellers.map(s => s.id === editingSeller.id ? { ...s, name: values.name, location: { lat: values.lat, lng: values.lng } } : s));
      toast({
        title: "Seller Updated",
        description: `${values.name} has been updated.`,
      });
    } else {
      const newSeller: Seller = {
        id: Math.floor(Date.now() / 1000), // simple numeric id
        name: values.name,
        location: {
          lat: values.lat,
          lng: values.lng,
        },
        status: 'active',
      };
      setSellers(prevSellers => [newSeller, ...prevSellers]);
      toast({
          title: "Seller Created",
          description: `${newSeller.name} has been added.`,
      });
    }
    
    form.reset();
    setIsDialogOpen(false);
    setEditingSeller(null);
  }

  function toggleSellerStatus(sellerId: number) {
    setSellers(prevSellers => {
        const updatedSellers = prevSellers.map(seller => {
            if (seller.id === sellerId) {
                const newStatus = seller.status === 'active' ? 'inactive' : 'active';
                toast({
                    title: `Seller ${newStatus === 'active' ? 'Activated' : 'Deactivated'}`,
                    description: `${seller.name}'s status has been updated.`,
                });
                return { ...seller, status: newStatus };
            }
            return seller;
        });
        return updatedSellers;
    });
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNewDialog}>
              <PlusCircle className="mr-2 h-4 w-4" /> Create Seller
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingSeller ? 'Edit Seller' : 'Create New Seller'}</DialogTitle>
              <DialogDescription>
                {editingSeller ? "Update the details for this seller." : "Fill out the details for the new course seller. Click save when you're done."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Pine Valley Golf Club" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="lat"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Latitude</FormLabel>
                        <FormControl>
                            <Input type="number" step="any" placeholder="39.90" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="lng"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Longitude</FormLabel>
                        <FormControl>
                            <Input type="number" step="any" placeholder="-74.92" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                <DialogFooter>
                  <Button type="submit">Save Seller</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Manage Sellers</CardTitle>
          <CardDescription>View, edit, or create new course sellers.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course Name</TableHead>
                <TableHead>Seller ID</TableHead>
                <TableHead>Orders (Current Month)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sellers.map(seller => (
                <TableRow key={seller.id}>
                  <TableCell className="font-medium">{seller.name}</TableCell>
                  <TableCell>
                    <code className="text-xs">{seller.id}</code>
                  </TableCell>
                  <TableCell>
                    {Math.floor(Math.random() * 200) + 50}
                  </TableCell>
                  <TableCell>
                  <Badge className={cn({
                      'bg-green-500 text-white': seller.status === 'active',
                      'bg-gray-500 text-white': seller.status === 'inactive',
                    })}>
                      {seller.status === 'active' ? 'Active' : 'Inactive'}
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
                        <DropdownMenuItem onClick={() => openEditDialog(seller)}>Edit Seller</DropdownMenuItem>
                        <DropdownMenuItem>View Dashboard</DropdownMenuItem>
                        <DropdownMenuItem 
                            onClick={() => toggleSellerStatus(seller.id)}
                            className={cn({'text-red-600': seller.status === 'active'})}
                        >
                          {seller.status === 'active' ? 'Deactivate' : 'Activate'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
