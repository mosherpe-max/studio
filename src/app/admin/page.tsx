
"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import { sellers as initialSellers, Seller, users as initialUsers, User, getSellerById } from '@/lib/placeholder-data';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select";
import { Separator } from '@/components/ui/separator';

const sellerSchema = z.object({
  name: z.string().min(2, { message: "Course name must be at least 2 characters." }),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

const userSchema = z.object({
    course: z.string().min(1, { message: "Please select a course." }),
    userId: z.string().min(2, { message: "User ID is required." }),
    role: z.string().min(1, { message: "Please select a role." }),
    firstName: z.string().min(2, { message: "First name is required." }),
    lastName: z.string().min(2, { message: "Last name is required." }),
});

type UserWithCourse = User & { courseName: string };

export default function AdminDashboard() {
  const { toast } = useToast();
  const [sellers, setSellers] = useState<Seller[]>(initialSellers);
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null);

  const [roleFilter, setRoleFilter] = useState<'all' | 'Driver' | 'Seller'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const sellerForm = useForm<z.infer<typeof sellerSchema>>({
    resolver: zodResolver(sellerSchema),
    defaultValues: {
      name: "",
      lat: 0,
      lng: 0,
    },
  });

  const userForm = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
        course: "",
        userId: "",
        role: "",
        firstName: "",
        lastName: "",
    }
  });

  function openEditDialog(seller: Seller) {
    setEditingSeller(seller);
    sellerForm.reset({
      name: seller.name,
      lat: seller.location.lat,
      lng: seller.location.lng,
    });
    setIsDialogOpen(true);
  }

  function openNewDialog() {
    setEditingSeller(null);
    sellerForm.reset({
      name: "",
      lat: 0,
      lng: 0,
    });
    setIsDialogOpen(true);
  }


  function onSellerSubmit(values: z.infer<typeof sellerSchema>) {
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
    
    sellerForm.reset();
    setIsDialogOpen(false);
    setEditingSeller(null);
  }

  function onUserSubmit(values: z.infer<typeof userSchema>) {
    const selectedSeller = sellers.find(s => s.name === values.course);
    if (!selectedSeller) return;

    const newUser: User = {
        id: values.userId,
        courseId: selectedSeller.id,
        role: values.role as 'Driver' | 'Seller',
        firstName: values.firstName,
        lastName: values.lastName,
        status: 'active',
    };

    setUsers(prevUsers => [newUser, ...prevUsers]);

    toast({
        title: "User Created",
        description: `${values.firstName} ${values.lastName} has been added as a ${values.role}.`,
    });
    userForm.reset();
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

  function toggleUserStatus(userId: string) {
    setUsers(prevUsers => {
        const updatedUsers = prevUsers.map(user => {
            if (user.id === userId) {
                const newStatus = user.status === 'active' ? 'inactive' : 'active';
                 toast({
                    title: `User ${newStatus === 'active' ? 'Activated' : 'Deactivated'}`,
                    description: `${user.firstName} ${user.lastName}'s status has been updated.`,
                });
                return { ...user, status: newStatus };
            }
            return user;
        });
        return updatedUsers;
    });
  }

  const usersWithCourseNames: UserWithCourse[] = users.map(user => {
      const seller = getSellerById(user.courseId);
      return {
          ...user,
          courseName: seller?.name || 'Unknown Course',
      };
  });

  const filteredUsers = usersWithCourseNames.filter(user => {
    const roleMatch = roleFilter === 'all' || user.role === roleFilter;
    const statusMatch = statusFilter === 'all' || user.status === statusFilter;
    return roleMatch && statusMatch;
  });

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
            <Form {...sellerForm}>
              <form onSubmit={sellerForm.handleSubmit(onSellerSubmit)} className="grid gap-4 py-4">
                <FormField
                  control={sellerForm.control}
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
                    control={sellerForm.control}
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
                    control={sellerForm.control}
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

      <div className="space-y-8">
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
                        {((seller.id * 37) % 200) + 50}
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

        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Manage Users</CardTitle>
                <CardDescription>Create new users and assign them to a course.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <Form {...userForm}>
                    <form onSubmit={userForm.handleSubmit(onUserSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                             <FormField
                                control={userForm.control}
                                name="course"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Course Name</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a course" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {sellers.map(seller => (
                                                <SelectItem key={seller.id} value={seller.name}>
                                                    {seller.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={userForm.control}
                                name="userId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>User ID</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. driver@pebble.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={userForm.control}
                                name="role"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Role</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="Driver">Driver</SelectItem>
                                            <SelectItem value="Seller">Seller</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={userForm.control}
                                name="firstName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>First Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="John" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={userForm.control}
                                name="lastName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Last Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Doe" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit">
                                <PlusCircle className="mr-2 h-4 w-4" /> Add User
                            </Button>
                        </div>
                    </form>
                </Form>
                <Separator />
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4 justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Filter by Role:</span>
                      <Button variant={roleFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setRoleFilter('all')}>All</Button>
                      <Button variant={roleFilter === 'Driver' ? 'default' : 'outline'} size="sm" onClick={() => setRoleFilter('Driver')}>Driver</Button>
                      <Button variant={roleFilter === 'Seller' ? 'default' : 'outline'} size="sm" onClick={() => setRoleFilter('Seller')}>Seller</Button>
                    </div>
                     <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Filter by Status:</span>
                      <Button variant={statusFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('all')}>All</Button>
                      <Button variant={statusFilter === 'active' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('active')}>Active</Button>
                      <Button variant={statusFilter === 'inactive' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('inactive')}>Inactive</Button>
                    </div>
                  </div>

                  <Table>
                      <TableHeader>
                          <TableRow>
                              <TableHead>Course Name</TableHead>
                              <TableHead>User ID</TableHead>
                              <TableHead>Role</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {filteredUsers.map(user => (
                              <TableRow key={user.id}>
                                  <TableCell className="font-medium">{user.courseName}</TableCell>
                                  <TableCell>
                                      <code className="text-xs">{user.id}</code>
                                  </TableCell>
                                  <TableCell>{user.role}</TableCell>
                                  <TableCell>{user.firstName} {user.lastName}</TableCell>
                                  <TableCell>
                                      <Badge className={cn({
                                          'bg-green-500 text-white': user.status === 'active',
                                          'bg-gray-500 text-white': user.status === 'inactive',
                                      })}>
                                          {user.status === 'active' ? 'Active' : 'Inactive'}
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
                                              <DropdownMenuItem 
                                                  onClick={() => toggleUserStatus(user.id)}
                                                  className={cn({'text-red-600': user.status === 'active'})}
                                              >
                                              {user.status === 'active' ? 'Deactivate' : 'Activate'}
                                              </DropdownMenuItem>
                                          </DropdownMenuContent>
                                      </DropdownMenu>
                                  </TableCell>
                              </TableRow>
                          ))}
                      </TableBody>
                  </Table>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );

    