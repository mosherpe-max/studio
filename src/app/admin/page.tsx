
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  MoreHorizontal,
  PlusCircle,
  Loader2,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  Edit,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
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
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useUser, useFirestore, useCollection, useAuth } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { useRouter } from 'next/navigation';
import { collection, doc, getDoc, getDocs, query, limit, deleteDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import type { Seller } from '@/lib/placeholder-data';
import { initializeApp, getApp, deleteApp, type FirebaseApp } from 'firebase/app';
import { getAuth as getAuthSecondary, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, Auth } from 'firebase/auth';
import { firebaseConfig } from '@/firebase/config';

const adminSchema = z.object({
  uid: z.string().min(1, { message: 'User ID is required.' }),
  email: z.string().email({ message: 'Invalid email address.' }),
  firstName: z.string().min(1, { message: 'First name is required.' }),
  lastName: z.string().min(1, { message: 'Last name is required.' }),
});

type KoopAdmin = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
};

const sellerSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Course name must be at least 2 characters.' }),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

type CourseUser = {
    uid: string;
    email: string;
    firstName: string;
    lastName: string;
    role: 'Driver' | 'Seller Admin';
    sellerId: string;
    status: 'active' | 'inactive';
};

const userSchema = z.object({
    uid: z.string().optional(),
    email: z.string().email({ message: 'A valid email is required.' }),
    firstName: z.string().min(1, { message: 'First name is required.' }),
    lastName: z.string().min(1, { message: 'Last name is required.' }),
    role: z.enum(['Driver', 'Seller Admin'], { required_error: 'Role is required.' }),
    sellerId: z.string().min(1, { message: 'Please assign a seller.' }),
    status: z.enum(['active', 'inactive']),
});


function AdminDashboardTables() {
    const firestore = useFirestore();
    const auth = useAuth();
    const { toast } = useToast();
    const { user } = useUser();

    // Dialog states
    const [isSellerDialogOpen, setIsSellerDialogOpen] = useState(false);
    const [isKoopAdminDialogOpen, setIsKoopAdminDialogOpen] = useState(false);
    const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);

    // Editing states
    const [editingSeller, setEditingSeller] = useState<Seller | null>(null);
    const [editingUser, setEditingUser] = useState<CourseUser | null>(null);

    // Data fetching
    const adminRolesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'roles_koop_admin') : null, [firestore]);
    const { data: koopAdmins, isLoading: isAdminRolesLoading } = useCollection<KoopAdmin>(adminRolesQuery);

    const sellersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'sellers') : null, [firestore]);
    const { data: sellers, isLoading: isSellersLoading } = useCollection<Seller>(sellersQuery);

    const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const { data: courseUsers, isLoading: isUsersLoading } = useCollection<CourseUser>(usersQuery);

    // Forms
    const adminForm = useForm<z.infer<typeof adminSchema>>({ resolver: zodResolver(adminSchema), defaultValues: { uid: '', email: '', firstName: '', lastName: '' } });
    const sellerForm = useForm<z.infer<typeof sellerSchema>>({ resolver: zodResolver(sellerSchema), defaultValues: { name: '', lat: 0, lng: 0 } });
    const userForm = useForm<z.infer<typeof userSchema>>({ resolver: zodResolver(userSchema), defaultValues: { email: '', firstName: '', lastName: '', role: 'Driver', sellerId: '', status: 'active' } });

    // Effect to reset forms when dialogs close
    useEffect(() => { if (!isKoopAdminDialogOpen) adminForm.reset(); }, [isKoopAdminDialogOpen, adminForm]);
    useEffect(() => { if (!isSellerDialogOpen) { sellerForm.reset(); setEditingSeller(null); } }, [isSellerDialogOpen, sellerForm]);
    useEffect(() => { if (!isUserDialogOpen) { userForm.reset(); setEditingUser(null); } }, [isUserDialogOpen, userForm]);

    // Seller handlers
    function openEditSellerDialog(seller: Seller) {
        setEditingSeller(seller);
        sellerForm.reset({ name: seller.name, lat: seller.location.lat, lng: seller.location.lng });
        setIsSellerDialogOpen(true);
    }
    
    function openNewSellerDialog() {
        setEditingSeller(null);
        sellerForm.reset({ name: '', lat: 0, lng: 0 });
        setIsSellerDialogOpen(true);
    }

    async function onSellerSubmit(values: z.infer<typeof sellerSchema>) {
        if (!firestore) return;
        const sellerData = { name: values.name, location: { lat: values.lat, lng: values.lng }, status: editingSeller?.status || 'active' };
        try {
            if (editingSeller) {
                await updateDoc(doc(firestore, 'sellers', editingSeller.id), sellerData);
                toast({ title: 'Seller Updated', description: `${values.name} has been updated.` });
            } else {
                const highestId = (sellers || []).reduce((maxId, s) => Math.max(maxId, parseInt(s.id, 10)), 0);
                const nextId = String(highestId + 1);
                await setDoc(doc(firestore, 'sellers', nextId), { ...sellerData, id: nextId });
                toast({ title: 'Seller Created', description: `${values.name} has been added.` });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Operation Failed', description: (error as Error).message });
        }
        setIsSellerDialogOpen(false);
    }

    async function deleteSeller(sellerId: string) {
        if (!firestore) return;
        try {
            await deleteDoc(doc(firestore, 'sellers', sellerId));
            toast({ title: 'Seller Deleted', description: 'The seller has been removed.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Deletion Failed', description: (error as Error).message });
        }
    }

    // Koop Admin handlers
    async function onAdminSubmit(values: z.infer<typeof adminSchema>) {
        if (!firestore) return;
        const adminData = { id: values.uid, username: values.email.split('@')[0], email: values.email, firstName: values.firstName, lastName: values.lastName, isActive: true };
        try {
            await setDoc(doc(firestore, 'roles_koop_admin', values.uid), adminData, { merge: true });
            toast({ title: 'Koop Admin Added', description: `${values.firstName} is now an admin.` });
        } catch(error) {
            toast({ variant: 'destructive', title: 'Operation Failed', description: (error as Error).message });
        }
        setIsKoopAdminDialogOpen(false);
    }
    
    async function toggleAdminStatus(admin: KoopAdmin) {
        if (!firestore || !user || admin.id === user.uid) {
            if(admin.id === user.uid) toast({ variant: "destructive", title: "Action Forbidden", description: "You cannot change your own admin status." });
            return;
        }
        await updateDoc(doc(firestore, 'roles_koop_admin', admin.id), { isActive: !admin.isActive });
        toast({ title: `Admin Status Updated`, description: `${admin.firstName}'s account is now ${!admin.isActive ? 'active' : 'inactive'}.` });
    }

    // User Handlers
    function openNewUserDialog() {
        setEditingUser(null);
        userForm.reset({ email: '', firstName: '', lastName: '', role: 'Driver', sellerId: '', status: 'active' });
        setIsUserDialogOpen(true);
    }

    function openEditUserDialog(user: CourseUser) {
        setEditingUser(user);
        userForm.reset({ ...user });
        setIsUserDialogOpen(true);
    }

    async function onUserSubmit(values: z.infer<typeof userSchema>) {
        if (!firestore || !auth) {
            toast({ variant: 'destructive', title: 'Error', description: 'Firestore or Auth service is not available.' });
            return;
        }

        const isNewUser = !editingUser;
        const { email, firstName, lastName, role, sellerId, status } = values;

        let secondaryApp: FirebaseApp | null = null;
        const secondaryAppName = 'secondary-auth-app';

        try {
            if (isNewUser) {
                // --- Create New User Flow ---
                // 1. Initialize a secondary Firebase app to create the user
                try {
                    secondaryApp = getApp(secondaryAppName);
                } catch (error) {
                    secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
                }
                const secondaryAuth = getAuthSecondary(secondaryApp);

                // 2. Create the user in Firebase Auth
                const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, `passwd_${Math.random()}`);
                const newAuthUser = userCredential.user;
                await updateProfile(newAuthUser, { displayName: `${firstName} ${lastName}` });
                
                // 3. Create the user profile in Firestore using the primary admin connection
                const userProfile = { uid: newAuthUser.uid, email, firstName, lastName, role, sellerId, status };
                await setDoc(doc(firestore, 'users', newAuthUser.uid), userProfile);
                
                // 4. Send password reset email for initial setup
                await sendPasswordResetEmail(auth, email);

                toast({ 
                    title: 'User Created & Email Sent', 
                    description: `Account for ${email} has been created. A password setup email has been sent.` 
                });
            } else {
                // --- Update Existing User Flow ---
                const userId = editingUser!.uid;
                const userProfile = { uid: userId, email, firstName, lastName, role, sellerId, status };
                await setDoc(doc(firestore, 'users', userId), userProfile, { merge: true });
                toast({ title: 'User Updated', description: `Account for ${email} has been updated.` });
            }
            
            setIsUserDialogOpen(false);

        } catch (error: any) {
            console.error("Error managing user:", error);
            let message = 'An unexpected error occurred.';
            if (error.code === 'auth/email-already-in-use') {
                message = 'A user with this email already exists.';
            } else if (error.code) {
                message = error.code;
            }
            toast({ variant: 'destructive', title: 'Operation Failed', description: message });
        } finally {
            // Clean up the secondary app instance
            if (secondaryApp) {
                await deleteApp(secondaryApp);
            }
        }
    }

    const isLoading = isAdminRolesLoading || isSellersLoading || isUsersLoading;
    const sellerOptions = useMemo(() => sellers?.filter(s => s.status === 'active') || [], [sellers]);

    return (
        <div className="container mx-auto px-4 py-8 space-y-8">
            <h1 className="font-headline text-3xl font-bold">Admin Dashboard</h1>

            {/* Koop Administrators Card */}
            <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Koop Administrators</CardTitle>
                        <CardDescription>Manage global administrators for the Koop platform.</CardDescription>
                    </div>
                    <Dialog open={isKoopAdminDialogOpen} onOpenChange={setIsKoopAdminDialogOpen}>
                        <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Add Koop Admin</Button></DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Add New Koop Admin</DialogTitle><DialogDescription>Enter the new admin's Firebase UID and details.</DialogDescription></DialogHeader>
                            <Form {...adminForm}><form onSubmit={adminForm.handleSubmit(onAdminSubmit)} className="space-y-4 py-4"><FormField control={adminForm.control} name="uid" render={({ field }) => (<FormItem><FormLabel>Firebase UID</FormLabel><FormControl><Input placeholder="User's unique Firebase ID" {...field} /></FormControl><FormMessage /></FormItem>)} /><FormField control={adminForm.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="admin@koop.com" {...field} /></FormControl><FormMessage /></FormItem>)} /><div className="grid grid-cols-2 gap-4"><FormField control={adminForm.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="Jane" {...field} /></FormControl><FormMessage /></FormItem>)} /><FormField control={adminForm.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>)} /></div><DialogFooter><Button type="submit">Save Admin</Button></DialogFooter></form></Form>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>UID</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {isLoading ? <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow> :
                            koopAdmins && koopAdmins.length > 0 ? koopAdmins.map((admin) => (
                                <TableRow key={admin.id}>
                                    <TableCell className="font-medium">{admin.firstName} {admin.lastName}</TableCell>
                                    <TableCell>{admin.email}</TableCell>
                                    <TableCell><code className='text-xs'>{admin.id}</code></TableCell>
                                    <TableCell><Badge variant={admin.isActive ? 'default' : 'secondary'} className={cn({ 'bg-green-500 text-white': admin.isActive, 'bg-gray-500 text-white': !admin.isActive })}>{admin.isActive ? 'Active' : 'Inactive'}</Badge></TableCell>
                                    <TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => toggleAdminStatus(admin)} disabled={admin.id === user?.uid}>{admin.isActive ? <ShieldOff className="h-4 w-4 text-red-600" /> : <ShieldCheck className="h-4 w-4 text-green-600" />}<span className="sr-only">{admin.isActive ? 'Deactivate' : 'Activate'}</span></Button></TableCell>
                                </TableRow>
                            )) : <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No administrators found.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Manage Users Card */}
            <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Manage Users</CardTitle>
                        <CardDescription>Add and manage drivers and seller admins for each course.</CardDescription>
                    </div>
                     <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
                        <DialogTrigger asChild><Button onClick={openNewUserDialog}><UserPlus className="mr-2 h-4 w-4" /> Add User</Button></DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>{editingUser ? 'Edit User' : 'Create New User'}</DialogTitle><DialogDescription>{editingUser ? 'Update the details for this user.' : 'Fill out the form to create a new user account.'}</DialogDescription></DialogHeader>
                            <Form {...userForm}><form onSubmit={userForm.handleSubmit(onUserSubmit)} className="space-y-4 py-4">
                                <FormField control={userForm.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="user@example.com" {...field} disabled={!!editingUser} /></FormControl><FormMessage /></FormItem>)} />
                                <div className="grid grid-cols-2 gap-4"><FormField control={userForm.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>)} /><FormField control={userForm.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Smith" {...field} /></FormControl><FormMessage /></FormItem>)} /></div>
                                <div className="grid grid-cols-2 gap-4"><FormField control={userForm.control} name="role" render={({ field }) => (<FormItem><FormLabel>Role</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Driver">Driver</SelectItem><SelectItem value="Seller Admin">Seller Admin</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} /><FormField control={userForm.control} name="sellerId" render={({ field }) => (<FormItem><FormLabel>Seller / Course</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Assign a course" /></SelectTrigger></FormControl><SelectContent>{sellerOptions.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} /></div>
                                <FormField control={userForm.control} name="status" render={({ field }) => (<FormItem><FormLabel>Status</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a status" /></SelectTrigger></FormControl><SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                                <DialogFooter><Button type="submit" disabled={userForm.formState.isSubmitting}>{userForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{editingUser ? 'Save Changes' : 'Create User'}</Button></DialogFooter>
                            </form></Form>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Assigned Seller</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {isLoading ? <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow> :
                        courseUsers && courseUsers.length > 0 ? courseUsers.map((cUser) => {
                            const sellerName = sellers?.find(s => s.id === cUser.sellerId)?.name || 'Unknown';
                            return (
                                <TableRow key={cUser.uid}>
                                    <TableCell className="font-medium">{cUser.firstName} {cUser.lastName}<div className="text-xs text-muted-foreground">{cUser.email}</div></TableCell>
                                    <TableCell>{cUser.role}</TableCell>
                                    <TableCell>{sellerName}</TableCell>
                                    <TableCell><Badge className={cn(cUser.status === 'active' ? 'bg-green-500 text-white' : 'bg-gray-500 text-white')}>{cUser.status}</Badge></TableCell>
                                    <TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => openEditUserDialog(cUser)}><Edit className="h-4 w-4" /><span className="sr-only">Edit User</span></Button></TableCell>
                                </TableRow>
                            )
                        }) : <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No course users found.</TableCell></TableRow>}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>

            {/* Manage Sellers Card */}
            <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Manage Sellers</CardTitle>
                    <CardDescription>View, edit, or create new course sellers.</CardDescription>
                </div>
                <Dialog open={isSellerDialogOpen} onOpenChange={setIsSellerDialogOpen}>
                    <DialogTrigger asChild><Button onClick={openNewSellerDialog}><PlusCircle className="mr-2 h-4 w-4" /> Create Seller</Button></DialogTrigger>
                    <DialogContent>
                        <DialogHeader><DialogTitle>{editingSeller ? 'Edit Seller' : 'Create New Seller'}</DialogTitle><DialogDescription>{editingSeller ? 'Update the details for this seller.' : 'Fill out the details for the new course seller.'}</DialogDescription></DialogHeader>
                        <Form {...sellerForm}><form onSubmit={sellerForm.handleSubmit(onSellerSubmit)} className="grid gap-4 py-4"><FormField control={sellerForm.control} name="name" render={({ field }) => (<FormItem><FormLabel>Course Name</FormLabel><FormControl><Input placeholder="e.g. Pine Valley Golf Club" {...field} /></FormControl><FormMessage /></FormItem>)} /><div className="grid grid-cols-2 gap-4"><FormField control={sellerForm.control} name="lat" render={({ field }) => (<FormItem><FormLabel>Latitude</FormLabel><FormControl><Input type="number" step="any" placeholder="39.90" {...field} /></FormControl><FormMessage /></FormItem>)} /><FormField control={sellerForm.control} name="lng" render={({ field }) => (<FormItem><FormLabel>Longitude</FormLabel><FormControl><Input type="number" step="any" placeholder="-74.92" {...field} /></FormControl><FormMessage /></FormItem>)} /></div><DialogFooter><Button type="submit">Save Seller</Button></DialogFooter></form></Form>
                    </DialogContent>
                </Dialog>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader><TableRow><TableHead>Course Name</TableHead><TableHead>Seller ID</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {isLoading ? <TableRow><TableCell colSpan={4} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow> :
                        sellers && sellers.length > 0 ? sellers.map((seller) => (
                            <TableRow key={seller.id}>
                                <TableCell className="font-medium">{seller.name}</TableCell>
                                <TableCell><code>{seller.id}</code></TableCell>
                                <TableCell><Badge className={cn({ 'bg-green-500 text-white': seller.status === 'active', 'bg-gray-500 text-white': seller.status === 'inactive' })}>{seller.status === 'active' ? 'Active' : 'Inactive'}</Badge></TableCell>
                                <TableCell className="text-right">
                                    <AlertDialog><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEditSellerDialog(seller)}><Edit className="mr-2 h-4 w-4" />Edit</DropdownMenuItem><DropdownMenuSeparator /><AlertDialogTrigger asChild><DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem></AlertDialogTrigger></DropdownMenuContent></DropdownMenu><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete the seller <span className="font-bold">{seller.name}</span>.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deleteSeller(seller.id)}>Continue</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                                </TableCell>
                            </TableRow>
                        )) : <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No sellers found.</TableCell></TableRow>}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
        </div>
    )
}

function FirstAdminSetup({ onAdminCreated }: { onAdminCreated: () => void }) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isKoopAdminDialogOpen, setIsKoopAdminDialogOpen] = useState(true);

    const adminForm = useForm<z.infer<typeof adminSchema>>({
        resolver: zodResolver(adminSchema),
        defaultValues: {
            uid: user?.uid || '',
            email: user?.email || '',
            firstName: '',
            lastName: '',
        },
    });

    useEffect(() => {
        if(user) {
            adminForm.reset({
                uid: user.uid,
                email: user.email || '',
                firstName: user.displayName?.split(' ')[0] || '',
                lastName: user.displayName?.split(' ')[1] || '',
            });
        }
    }, [user, adminForm]);


    async function onAdminSubmit(values: z.infer<typeof adminSchema>) {
        if (!firestore || !user) return;
        
        try {
            const batch = writeBatch(firestore);

            const adminRoleRef = doc(firestore, 'roles_koop_admin', user.uid);
            const adminData = {
                id: values.uid,
                username: values.email.split('@')[0],
                email: values.email,
                firstName: values.firstName,
                lastName: values.lastName,
                isActive: true,
            };
            batch.set(adminRoleRef, adminData);

            await batch.commit();

            toast({
              title: 'Koop Admin Created',
              description: `${values.firstName} ${values.lastName} is now the first admin.`,
            });
            onAdminCreated();

        } catch (error) {
            console.error("Failed to create first admin:", error);
            toast({
                variant: 'destructive',
                title: 'Setup Failed',
                description: 'Could not create the first administrator. Please try again.',
            });
        } finally {
            adminForm.reset();
            setIsKoopAdminDialogOpen(false);
        }
    }
    
    return (
        <div className="container mx-auto px-4 py-8 text-center">
            <Card className="mx-auto max-w-lg">
            <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                <UserPlus className="h-8 w-8 text-primary" />
                Create the First Administrator
                </CardTitle>
                <CardDescription>
                Welcome! To secure your application, create the first administrator account. Your user details have been pre-filled.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Dialog
                open={isKoopAdminDialogOpen}
                onOpenChange={setIsKoopAdminDialogOpen}
                >
                <DialogTrigger asChild>
                    <Button size="lg">Get Started</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle>Add First Koop Admin</DialogTitle>
                    <DialogDescription>
                        Enter the User ID, email, and name for the first administrator.
                    </DialogDescription>
                    </DialogHeader>
                    <Form {...adminForm}>
                    <form
                        onSubmit={adminForm.handleSubmit(onAdminSubmit)}
                        className="space-y-4 py-4"
                    >
                        <FormField
                        control={adminForm.control}
                        name="uid"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Firebase UID</FormLabel>
                            <FormControl>
                                <Input
                                placeholder="User's unique Firebase ID"
                                {...field}
                                readOnly
                                className="bg-muted"
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={adminForm.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                                <Input
                                type="email"
                                placeholder="admin@koop.com"
                                {...field}
                                readOnly
                                className="bg-muted"
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={adminForm.control}
                            name="firstName"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>First Name</FormLabel>
                                <FormControl>
                                <Input placeholder="Jane" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        <FormField
                            control={adminForm.control}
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
                        <DialogFooter>
                        <Button type="submit">Create First Admin</Button>
                        </DialogFooter>
                    </form>
                    </Form>
                </DialogContent>
                </Dialog>
            </CardContent>
            </Card>
        </div>
    );
}

export default function AdminDashboard() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const [authStatus, setAuthStatus] = useState<'loading' | 'admin' | 'no-admin' | 'first-admin' | 'redirecting'>('loading');
  
    const checkAdminStatus = useCallback(async () => {
        if (!user || !firestore) return;

        setAuthStatus('loading');
        try {
          const adminDocRef = doc(firestore, 'roles_koop_admin', user.uid);
          const docSnap = await getDoc(adminDocRef);
  
          if (docSnap.exists() && docSnap.data().isActive) {
            setAuthStatus('admin');
          } else {
            const rolesCollectionRef = collection(firestore, 'roles_koop_admin');
            const q = query(rolesCollectionRef, limit(1));
            const collectionSnap = await getDocs(q);
  
            if (collectionSnap.empty) {
              setAuthStatus('first-admin');
            } else {
              setAuthStatus('no-admin');
            }
          }
        } catch (error) {
          console.error("Permission check failed, assuming non-admin.", error);
          setAuthStatus('no-admin');
        }
      }, [user, firestore]);

    useEffect(() => {
        if (isUserLoading || !firestore) {
            return;
        };

        if (!user) {
          setAuthStatus('redirecting');
          router.push('/admin/login');
          return;
        }
    
        checkAdminStatus();
      }, [user, firestore, isUserLoading, router, checkAdminStatus]);
  
    if (authStatus === 'loading' || authStatus === 'redirecting') {
      return (
        <div className="flex h-[calc(100vh-10rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="ml-4">Verifying permissions...</p>
        </div>
      );
    }
  
    if (authStatus === 'first-admin') {
      return <FirstAdminSetup onAdminCreated={checkAdminStatus} />;
    }
    
    if (authStatus === 'no-admin') {
      return (
        <div className="container mx-auto px-4 py-8 text-center">
          <Card className="mx-auto max-w-md">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
            </CardHeader>
            <CardContent>
              <p>You are not authorized to view this page.</p>
              <p className="mt-2 text-sm text-muted-foreground">Please contact a system administrator to request access or log in with an admin account.</p>
              <Button onClick={() => router.push('/admin/login')} className="mt-4">
                Go to Login
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }
  
    if (authStatus === 'admin') {
      return <AdminDashboardTables />;
    }
    
    return null;
}
  

    
