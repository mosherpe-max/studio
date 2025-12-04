
"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, PlusCircle, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { sellers as initialSellers, Seller, users as initialUsers, User } from '@/lib/placeholder-data';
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
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, doc, getDocs } from 'firebase/firestore';
import { updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase/non-blocking-updates';

// New schema for Koop Admins
const adminSchema = z.object({
  uid: z.string().min(1, { message: "User ID is required." }),
  email: z.string().email({ message: "Invalid email address." }),
  firstName: z.string().min(1, { message: "First name is required." }),
  lastName: z.string().min(1, { message: "Last name is required." }),
});

type KoopAdmin = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
};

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
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

  // State for original functionality
  const [sellers, setSellers] = useState<Seller[]>(initialSellers);
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [isSellerDialogOpen, setIsSellerDialogOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null);

  // State for new Koop Admin functionality
  const [isKoopAdminDialogOpen, setIsKoopAdminDialogOpen] = useState(false);
  const [noAdminsExist, setNoAdminsExist] = useState<boolean | null>(null);

  const adminDocRef = useMemoFirebase(() => {
    if (firestore && user) {
      return doc(firestore, 'roles_koop_admin', user.uid);
    }
    return null;
  }, [firestore, user]);

  const { data: adminRole, isLoading: isAdminRoleLoading } = useDoc<KoopAdmin>(adminDocRef);
  const isKoopAdmin = adminRole !== null;
  
  useEffect(() => {
    // This effect handles redirection for unauthenticated users.
    if (!isUserLoading && !user) {
      router.push('/admin/login');
    }
  }, [user, isUserLoading, router]);
  
  useEffect(() => {
    // This effect checks if any admins exist to handle the "first admin" case.
    // It only runs if the user is authenticated.
    if (firestore && user) { 
      const allAdminsRef = collection(firestore, 'roles_koop_admin');
      getDocs(allAdminsRef).then(snapshot => {
        setNoAdminsExist(snapshot.empty);
      }).catch(err => {
        if (err.code === 'permission-denied') {
          // This case happens if a non-admin is trying to list admins when admins exist.
          // We can infer that admins do exist.
          setNoAdminsExist(false);
        }
      });
    } else if (!isUserLoading && !user) {
        // If not authenticated, reset the check
        setNoAdminsExist(null); 
    }
  }, [firestore, user, isUserLoading]);


  const adminRolesRef = useMemoFirebase(() => {
    // Only attempt to fetch the list of admins if the current user *is* an admin.
    if (firestore && isKoopAdmin) {
      return collection(firestore, 'roles_koop_admin');
    }
    return null;
  }, [firestore, isKoopAdmin]);

  const { data: koopAdmins, isLoading: isAdminRolesLoading } = useCollection<KoopAdmin>(adminRolesRef);

  const adminForm = useForm<z.infer<typeof adminSchema>>({
    resolver: zodResolver(adminSchema),
    defaultValues: { uid: "", email: "", firstName: "", lastName: "" },
  });

  const sellerForm = useForm<z.infer<typeof sellerSchema>>({
    resolver: zodResolver(sellerSchema),
    defaultValues: { name: "", lat: 0, lng: 0 },
  });

  const userForm = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: { course: "", userId: "", role: "", firstName: "", lastName: "" }
  });

  function openEditSellerDialog(seller: Seller) {
    setEditingSeller(seller);
    sellerForm.reset({ name: seller.name, lat: seller.location.lat, lng: seller.location.lng });
    setIsSellerDialogOpen(true);
  }

  function openNewSellerDialog() {
    setEditingSeller(null);
    sellerForm.reset({ name: "", lat: 0, lng: 0 });
    setIsSellerDialogOpen(true);
  }

  function onSellerSubmit(values: z.infer<typeof sellerSchema>) {
    if (editingSeller) {
      setSellers(prev => prev.map(s => s.id === editingSeller.id ? { ...s, name: values.name, location: { lat: values.lat, lng: values.lng } } : s));
      toast({ title: "Seller Updated", description: `${values.name} has been updated.` });
    } else {
      const newSellerId = sellers.length > 0 ? Math.max(...sellers.map(s => s.id)) + 1 : 1;
      const newSeller: Seller = { id: newSellerId, name: values.name, location: { lat: values.lat, lng: values.lng }, status: 'active' };
      setSellers(prev => [newSeller, ...prev]);
      toast({ title: "Seller Created", description: `${newSeller.name} has been added.` });
    }
    sellerForm.reset();
    setIsSellerDialogOpen(false);
    setEditingSeller(null);
  }

  function onUserSubmit(values: z.infer<typeof userSchema>) {
    const selectedSeller = sellers.find(s => s.name === values.course);
    if (!selectedSeller) return;
    const newUser: User = { id: values.userId, courseId: selectedSeller.id, role: values.role as 'Driver' | 'Seller', firstName: values.firstName, lastName: values.lastName, status: 'active' };
    setUsers(prev => [newUser, ...prev]);
    toast({ title: "User Created", description: `${values.firstName} ${values.lastName} has been added as a ${values.role}.` });
    userForm.reset();
  }
  
  function onAdminSubmit(values: z.infer<typeof adminSchema>) {
    if (!firestore) return;
    const newAdminRef = doc(firestore, 'roles_koop_admin', values.uid);
    const adminData = {
        id: values.uid,
        username: values.email.split('@')[0],
        email: values.email,
        firstName: values.firstName,
        lastName: values.lastName,
        isActive: true
    };
    setDocumentNonBlocking(newAdminRef, adminData, { merge: true });
    toast({ title: "Koop Admin Added", description: `${values.firstName} ${values.lastName} is now an admin.` });
    adminForm.reset();
    setIsKoopAdminDialogOpen(false);
  }

  function toggleAdminStatus(admin: KoopAdmin) {
    if (!firestore) return;
    const adminRef = doc(firestore, 'roles_koop_admin', admin.id);
    const newStatus = !admin.isActive;
    updateDocumentNonBlocking(adminRef, { isActive: newStatus });
    toast({ title: `Admin Status Updated`, description: `${admin.firstName}'s account is now ${newStatus ? 'active' : 'inactive'}.` });
  }

  // --- Render Logic ---

  // 1. Primary loading gate: wait for auth status to be resolved.
  //    The useEffect above will handle redirection if the user is not logged in.
  if (isUserLoading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  // At this point, `isUserLoading` is false.
  // The redirection useEffect should have fired if `user` is null.
  // If `user` is still null here, it means the redirect is in progress, so we continue to show the loader.
  if (!user) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }
  
  // 2. Secondary loading gate:
  //    Now that we have a user, wait for their admin role and the "noAdminsExist" check to complete.
  const isCheckingPermissions = isAdminRoleLoading || noAdminsExist === null;
  if (isCheckingPermissions) {
      return <div className="flex h-screen items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  // 3. Permission check:
  //    After all loading is done, check if the user has the required permissions.
  if (!isKoopAdmin && !noAdminsExist) {
    return <div className="container mx-auto px-4 py-8 text-center"><p>Access Denied. You are not authorized to view this page.</p></div>;
  }
  
  const usersWithCourseNames: UserWithCourse[] = users.map(user => {
      const seller = sellers.find(s => s.id === user.courseId);
      return { ...user, courseName: seller?.name || 'Unknown Course' };
  }).sort((a, b) => a.courseName.localeCompare(b.courseName) || a.lastName.localeCompare(b.lastName));


  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
      </div>

      <div className="space-y-8">

        {/* KOOP ADMIN MANAGEMENT */}
        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Koop Administrators</CardTitle>
              <CardDescription>Manage global administrators for the Koop platform.</CardDescription>
            </div>
            <Dialog open={isKoopAdminDialogOpen} onOpenChange={setIsKoopAdminDialogOpen}>
              <DialogTrigger asChild>
                <Button><PlusCircle className="mr-2 h-4 w-4" /> Add Koop Admin</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{noAdminsExist ? "Create First Admin" : "Add New Koop Admin"}</DialogTitle>
                  <DialogDescription>{noAdminsExist ? "There are no admins yet. Add the first one now." : "Enter the new admin's Firebase UID and details."}</DialogDescription>
                </DialogHeader>
                <Form {...adminForm}>
                  <form onSubmit={adminForm.handleSubmit(onAdminSubmit)} className="space-y-4 py-4">
                    <FormField control={adminForm.control} name="uid" render={({ field }) => (
                      <FormItem><FormLabel>Firebase UID</FormLabel><FormControl><Input placeholder="User's unique Firebase ID" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={adminForm.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="admin@koop.com" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={adminForm.control} name="firstName" render={({ field }) => (
                        <FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="Jane" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={adminForm.control} name="lastName" render={({ field }) => (
                        <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <DialogFooter>
                      <Button type="submit">Save Admin</Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>UID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isAdminRolesLoading && isKoopAdmin ? (
                    <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                ) : (
                  (koopAdmins && koopAdmins.length > 0) ? (
                    koopAdmins.map(admin => (
                      <TableRow key={admin.id}>
                        <TableCell className="font-medium">{admin.firstName} {admin.lastName}</TableCell>
                        <TableCell>{admin.email}</TableCell>
                        <TableCell><code>{admin.id}</code></TableCell>
                        <TableCell>
                          <Badge variant={admin.isActive ? 'default' : 'secondary'} className={cn({'bg-green-500 text-white': admin.isActive, 'bg-gray-500 text-white': !admin.isActive})}>
                            {admin.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                         <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => toggleAdminStatus(admin)}>
                              {admin.isActive ? <ShieldOff className="h-4 w-4 text-red-600"/> : <ShieldCheck className="h-4 w-4 text-green-600"/>}
                              <span className="sr-only">{admin.isActive ? 'Deactivate' : 'Activate'}</span>
                            </Button>
                         </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No administrators found. Click "Add Koop Admin" to create the first one.
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* SELLER MANAGEMENT */}
        <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Manage Sellers</CardTitle>
                <CardDescription>View, edit, or create new course sellers.</CardDescription>
              </div>
              <Dialog open={isSellerDialogOpen} onOpenChange={setIsSellerDialogOpen}>
                <DialogTrigger asChild><Button onClick={openNewSellerDialog}><PlusCircle className="mr-2 h-4 w-4" /> Create Seller</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingSeller ? 'Edit Seller' : 'Create New Seller'}</DialogTitle>
                    <DialogDescription>{editingSeller ? "Update the details for this seller." : "Fill out the details for the new course seller."}</DialogDescription>
                  </DialogHeader>
                  <Form {...sellerForm}>
                    <form onSubmit={sellerForm.handleSubmit(onSellerSubmit)} className="grid gap-4 py-4">
                      <FormField control={sellerForm.control} name="name" render={({ field }) => (<FormItem><FormLabel>Course Name</FormLabel><FormControl><Input placeholder="e.g. Pine Valley Golf Club" {...field} /></FormControl><FormMessage /></FormItem>)} />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={sellerForm.control} name="lat" render={({ field }) => (<FormItem><FormLabel>Latitude</FormLabel><FormControl><Input type="number" step="any" placeholder="39.90" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={sellerForm.control} name="lng" render={({ field }) => (<FormItem><FormLabel>Longitude</FormLabel><FormControl><Input type="number" step="any" placeholder="-74.92" {...field} /></FormControl><FormMessage /></FormItem>)} />
                      </div>
                      <DialogFooter><Button type="submit">Save Seller</Button></DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Course Name</TableHead><TableHead>Seller ID</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                {sellers.map(seller => (<TableRow key={seller.id}><TableCell className="font-medium">{seller.name}</TableCell><TableCell><code>{seller.id}</code></TableCell><TableCell><Badge className={cn({'bg-green-500 text-white': seller.status === 'active', 'bg-gray-500 text-white': seller.status === 'inactive'})}>{seller.status === 'active' ? 'Active' : 'Inactive'}</Badge></TableCell><TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEditSellerDialog(seller)}>Edit</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell></TableRow>))}
                </TableBody>
              </Table>
            </CardContent>
        </Card>

        {/* USER MANAGEMENT */}
        <Card className="shadow-lg">
            <CardHeader><CardTitle>Manage Users</CardTitle><CardDescription>Create new users and assign them to a course.</CardDescription></CardHeader>
            <CardContent className="space-y-6">
                <Form {...userForm}>
                    <form onSubmit={userForm.handleSubmit(onUserSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                             <FormField control={userForm.control} name="course" render={({ field }) => (<FormItem><FormLabel>Course Name</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger></FormControl><SelectContent>{sellers.map(seller => (<SelectItem key={seller.id} value={seller.name}>{seller.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)} />
                            <FormField control={userForm.control} name="userId" render={({ field }) => (<FormItem><FormLabel>User ID</FormLabel><FormControl><Input placeholder="e.g. driver@pebble.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={userForm.control} name="role" render={({ field }) => (<FormItem><FormLabel>Role</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Driver">Driver</SelectItem><SelectItem value="Seller">Seller</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={userForm.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>)} />
                             <FormField control={userForm.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>
                        <div className="flex justify-end"><Button type="submit"><PlusCircle className="mr-2 h-4 w-4" /> Add User</Button></div>
                    </form>
                </Form>
                <Separator />
                <Table>
                    <TableHeader><TableRow><TableHead>Course</TableHead><TableHead>User ID</TableHead><TableHead>Role</TableHead><TableHead>Name</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>{usersWithCourseNames.map(user => (<TableRow key={user.id}><TableCell className="font-medium">{user.courseName}</TableCell><TableCell><code>{user.id}</code></TableCell><TableCell>{user.role}</TableCell><TableCell>{user.firstName} {user.lastName}</TableCell><TableCell><Badge className={cn({'bg-green-500 text-white': user.status === 'active', 'bg-gray-500 text-white': user.status === 'inactive'})}>{user.status === 'active' ? 'Active' : 'Inactive'}</Badge></TableCell><TableCell className="text-right"><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></TableCell></TableRow>))}</TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
