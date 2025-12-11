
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
  KeyRound,
} from 'lucide-react';
import type {
  UserProfile,
} from '@/lib/placeholder-data';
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
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth, useFirebaseApp } from '@/firebase';
import { useRouter } from 'next/navigation';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, limit, deleteDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import type { Seller } from '@/lib/placeholder-data';
import { sendPasswordResetEmail } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import type { UserRole } from '@/lib/placeholder-data';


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

const userSchema = z.object({
  uid: z.string().optional(),
  email: z.string().email({ message: 'Invalid email address.' }),
  courseId: z.string().min(1, { message: 'Please select a course.' }),
  role: z.string().min(1, { message: 'Please select a role.' }),
  firstName: z.string().min(2, { message: 'First name is required.' }),
  lastName: z.string().min(2, { message: 'Last name is required.' }),
});


type UserWithCourse = UserProfile & { courseName: string };

function AdminDashboardTables() {
    const mainApp = useFirebaseApp();
    const firestore = useFirestore();
    const auth = useAuth();
    const { toast } = useToast();
    const { user } = useUser();

    const [isSellerDialogOpen, setIsSellerDialogOpen] = useState(false);
    const [editingSeller, setEditingSeller] = useState<Seller | null>(null);
    const [isKoopAdminDialogOpen, setIsKoopAdminDialogOpen] = useState(false);
    const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<UserWithCourse | null>(null);
    const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);
    const [isDeleteUserAlertOpen, setIsDeleteUserAlertOpen] = useState(false);
    const [isSubmittingUser, setIsSubmittingUser] = useState(false);


    const adminRolesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'roles_koop_admin');
    }, [firestore]);
    const { data: koopAdmins, isLoading: isAdminRolesLoading } = useCollection<KoopAdmin>(adminRolesQuery);

    const sellersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'sellers');
    }, [firestore]);
    const { data: sellers, isLoading: isSellersLoading } = useCollection<Seller>(sellersQuery);
    
    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'users');
    }, [firestore]);
    const { data: users, isLoading: isUsersLoading } = useCollection<UserProfile>(usersQuery);

    const adminForm = useForm<z.infer<typeof adminSchema>>({
        resolver: zodResolver(adminSchema),
        defaultValues: { uid: '', email: '', firstName: '', lastName: '' },
    });
    
    const sellerForm = useForm<z.infer<typeof sellerSchema>>({
        resolver: zodResolver(sellerSchema),
        defaultValues: { name: '', lat: 0, lng: 0 },
    });
    
    const userForm = useForm<z.infer<typeof userSchema>>({
        resolver: zodResolver(userSchema),
        defaultValues: {
            uid: '',
            email: '',
            courseId: '',
            role: '',
            firstName: '',
            lastName: '',
        },
    });

    useEffect(() => {
        if (!isKoopAdminDialogOpen) {
          adminForm.reset({ uid: '', email: '', firstName: '', lastName: '' });
        }
    }, [isKoopAdminDialogOpen, adminForm]);

    useEffect(() => {
        if (isUserDialogOpen) {
          if (editingUser) {
            userForm.reset({
              uid: editingUser.uid,
              email: editingUser.email,
              courseId: editingUser.courseId,
              role: editingUser.role,
              firstName: editingUser.firstName,
              lastName: editingUser.lastName,
            });
          }
        } else {
          userForm.reset({ uid: '', email: '', courseId: '', role: '', firstName: '', lastName: '' });
          setEditingUser(null);
        }
    }, [isUserDialogOpen, editingUser, userForm]);

    function openEditSellerDialog(seller: Seller) {
        setEditingSeller(seller);
        sellerForm.reset({
          name: seller.name,
          lat: seller.location.lat,
          lng: seller.location.lng,
        });
        setIsSellerDialogOpen(true);
    }
    
    function openNewSellerDialog() {
        setEditingSeller(null);
        sellerForm.reset({ name: '', lat: 0, lng: 0 });
        setIsSellerDialogOpen(true);
    }

    async function onSellerSubmit(values: z.infer<typeof sellerSchema>) {
        if (!firestore) return;
      
        const sellerData = {
          name: values.name,
          location: { lat: values.lat, lng: values.lng },
          status: editingSeller?.status || 'active',
        };
      
        try {
            if (editingSeller) {
                const sellerRef = doc(firestore, 'sellers', editingSeller.id);
                await updateDoc(sellerRef, sellerData);
                toast({ title: 'Seller Updated', description: `${values.name} has been updated.` });
            } else {
                const currentSellers = sellers || [];
                const highestId = currentSellers.reduce((maxId, seller) => {
                    const currentId = parseInt(seller.id, 10);
                    return !isNaN(currentId) && currentId > maxId ? currentId : maxId;
                }, 0);
                const nextId = String(highestId + 1);
        
                const newDocRef = doc(firestore, 'sellers', nextId);
                const newSellerData = { ...sellerData, id: nextId };
        
                await setDoc(newDocRef, newSellerData);
                
                toast({ title: 'Seller Created', description: `${values.name} has been added with ID ${nextId}.` });
            }
        } catch (error) {
            console.error("Seller submission error:", error);
            toast({ variant: 'destructive', title: 'Operation Failed', description: (error as Error).message });
        }
      
        sellerForm.reset();
        setIsSellerDialogOpen(false);
        setEditingSeller(null);
    }

    async function deleteSeller(sellerId: string) {
        if (!firestore) return;
        const sellerRef = doc(firestore, 'sellers', sellerId);
        
        try {
            await deleteDoc(sellerRef);
            toast({
                title: 'Seller Deleted',
                description: 'The seller has been permanently removed.',
            });
        } catch (error) {
            console.error('Failed to delete seller:', error);
            toast({
                title: 'Deletion Failed',
                description: 'Could not delete the seller. See console for details.',
                variant: 'destructive',
            });
        }
    }

    const onUserSubmit = async (values: z.infer<typeof userSchema>) => {
        if (!firestore || !mainApp) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Database service not available.',
            });
            return;
        }
        setIsSubmittingUser(true);

        if (editingUser) {
            // Logic for updating an existing user's profile
            try {
                const userRef = doc(firestore, 'users', editingUser.uid);
                await updateDoc(userRef, {
                    courseId: values.courseId,
                    role: values.role,
                    firstName: values.firstName,
                    lastName: values.lastName,
                });
                toast({
                    title: 'User Updated',
                    description: `${values.firstName} ${values.lastName}'s profile has been updated.`,
                });
            } catch (error) {
                console.error('Error updating user profile:', error);
                toast({
                    variant: 'destructive',
                    title: 'Update Failed',
                    description: (error as Error).message || 'Could not update user profile.',
                });
            } finally {
                setIsSubmittingUser(false);
                setIsUserDialogOpen(false);
                userForm.reset();
                setEditingUser(null);
            }
            return;
        }

        // --- Logic for CREATING a new user ---
        const tempAppName = `create-user-${Date.now()}`;
        let secondaryApp;

        try {
            // Create a temporary, secondary Firebase app instance
            secondaryApp = initializeApp(mainApp.options, tempAppName);
            const secondaryAuth = getAuth(secondaryApp);

            // 1. Create the user in Firebase Auth with the secondary app instance
            const randomPassword = Math.random().toString(36).slice(-10);
            const userCredential = await createUserWithEmailAndPassword(
                secondaryAuth,
                values.email,
                randomPassword
            );
            const newUser = userCredential.user;

            // 2. Create the user's profile document in Firestore using their new UID
            //    and the MAIN (admin) Firestore instance.
            const userDocRef = doc(firestore, 'users', newUser.uid);
            await setDoc(userDocRef, {
                uid: newUser.uid,
                email: values.email,
                courseId: values.courseId,
                role: values.role as UserRole,
                firstName: values.firstName,
                lastName: values.lastName,
                status: 'active',
            });

            toast({
                title: 'User Created Successfully',
                description: `Account for ${values.email} is ready. A password reset email can now be sent.`,
            });
        } catch (error) {
            console.error('Error creating user:', error);
            let errorMessage = 'An unknown error occurred.';
            if (error instanceof FirebaseError) {
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        errorMessage = 'This email is already in use by another account.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage = 'The email address is not valid.';
                        break;
                    case 'permission-denied':
                         errorMessage = 'You do not have permission to create this user.';
                         break;
                    default:
                        errorMessage = `An unexpected Firebase error occurred: ${error.message}`;
                        break;
                }
            } else if (error instanceof Error) {
                errorMessage = error.message;
            }
            toast({
                variant: 'destructive',
                title: 'Operation Failed',
                description: errorMessage,
            });
        } finally {
            // 3. IMPORTANT: Always clean up the secondary app instance
            if (secondaryApp) {
                await firebaseSignOut(getAuth(secondaryApp));
                await deleteApp(secondaryApp);
            }
            setIsSubmittingUser(false);
            setIsUserDialogOpen(false);
            userForm.reset();
        }
    };

    function openEditUserDialog(user: UserWithCourse) {
        setEditingUser(user);
        userForm.reset({
          uid: user.uid,
          email: user.email,
          courseId: user.courseId || '',
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
        });
        setIsUserDialogOpen(true);
    }
    
    async function toggleUserStatus(user: UserProfile) {
        if (!firestore) return;
        const userRef = doc(firestore, 'users', user.uid);
        const newStatus = user.status === 'active' ? 'inactive' : 'active';
        try {
            await updateDoc(userRef, { status: newStatus });
            toast({
                title: 'User Status Updated',
                description: `${user.firstName} is now ${newStatus}.`
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Status Update Failed',
                description: (error as Error).message,
            });
        }
    }

    const handleDeleteUser = useCallback(async () => {
        if (!firestore || !userToDelete) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not delete user. Service or user data missing.' });
            return;
        }

        const userDocRef = doc(firestore, 'users', userToDelete.uid);

        try {
            await deleteDoc(userDocRef);
            // Note: Deleting the Firebase Auth user requires a backend function (or Admin SDK)
            // This is a common pattern: disable/delete the profile, then an admin cleans up the auth user.
            toast({
                title: 'User Profile Deleted',
                description: `Profile for ${userToDelete.email} removed. IMPORTANT: Their login must be deleted separately from the Firebase Console.`,
                duration: 10000
            });
        } catch (error) {
            console.error("Failed to delete user profile:", error);
            toast({
                title: 'Profile Deletion Failed',
                description: `Could not delete profile for ${userToDelete.email}. See console for details.`,
                variant: 'destructive',
            });
        } finally {
            setIsDeleteUserAlertOpen(false);
            setUserToDelete(null);
        }
    }, [firestore, userToDelete, toast]);

    const openDeleteUserDialog = (user: UserProfile) => {
        setUserToDelete(user);
        setIsDeleteUserAlertOpen(true);
    };
      
    async function sendResetEmail(email: string) {
        if (!auth) return;
        try {
            await sendPasswordResetEmail(auth, email);
            toast({
                title: "Password Reset Email Sent",
                description: `An email has been sent to ${email} with instructions.`,
            });
        } catch(error) {
            toast({
                variant: "destructive",
                title: "Failed to Send Email",
                description: (error as Error).message || "An unknown error occurred.",
            });
        }
    }

    async function onAdminSubmit(values: z.infer<typeof adminSchema>) {
        if (!firestore) return;
        const newAdminRef = doc(firestore, 'roles_koop_admin', values.uid);
        const adminData = {
          id: values.uid,
          username: values.email.split('@')[0],
          email: values.email,
          firstName: values.firstName,
          lastName: values.lastName,
          isActive: true,
        };
        try {
            await setDoc(newAdminRef, adminData, { merge: true });
            toast({
              title: 'Koop Admin Added',
              description: `${values.firstName} ${values.lastName} is now an admin.`,
            });
        } catch(error) {
            console.error("Admin submission error:", error);
            toast({ variant: 'destructive', title: 'Operation Failed', description: (error as Error).message });
        }
        adminForm.reset();
        setIsKoopAdminDialogOpen(false);
    }
    
    async function toggleAdminStatus(admin: KoopAdmin) {
        if (!firestore || !user) return;
        if(admin.id === user.uid) {
            toast({
                variant: "destructive",
                title: "Action Forbidden",
                description: "You cannot change your own admin status.",
            });
            return;
        }
        const adminRef = doc(firestore, 'roles_koop_admin', admin.id);
        const newStatus = !admin.isActive;
        await updateDoc(adminRef, { isActive: newStatus });
        toast({
          title: `Admin Status Updated`,
          description: `${admin.firstName}'s account is now ${newStatus ? 'active' : 'inactive'}.`,
        });
    }

    const usersWithCourseNames: UserWithCourse[] = useMemo(() => (users && sellers ? users
        .map((user) => {
          const seller = sellers.find((s) => String(s.id) === String(user.courseId));
          return { ...user, courseName: seller?.name || 'Unknown Course' };
        })
        .sort((a, b) => {
          const courseCompare = a.courseName.localeCompare(b.courseName);
          if (courseCompare !== 0) return courseCompare;
          return a.lastName.localeCompare(b.lastName);
        }) : []), [users, sellers]);

    const isLoading = isAdminRolesLoading || isSellersLoading || isUsersLoading;


    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mb-6 flex items-center justify-between">
            <h1 className="font-headline text-3xl font-bold">Admin Dashboard</h1>
            </div>

            <div className="space-y-8">
            <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Koop Administrators</CardTitle>
                    <CardDescription>
                    Manage global administrators for the Koop platform.
                    </CardDescription>
                </div>
                <Dialog
                    open={isKoopAdminDialogOpen}
                    onOpenChange={setIsKoopAdminDialogOpen}
                >
                    <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Koop Admin
                    </Button>
                    </DialogTrigger>
                    <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Koop Admin</DialogTitle>
                        <DialogDescription>
                        Enter the new admin's Firebase UID and details.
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
                    {isLoading ? (
                        <TableRow>
                        <TableCell colSpan={5} className="text-center">
                            <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                        </TableRow>
                    ) : koopAdmins && koopAdmins.length > 0 ? (
                        koopAdmins.map((admin) => (
                        <TableRow key={admin.id}>
                            <TableCell className="font-medium">
                            {admin.firstName} {admin.lastName}
                            </TableCell>
                            <TableCell>{admin.email}</TableCell>
                            <TableCell>
                            <code className='text-xs'>{admin.id}</code>
                            </TableCell>
                            <TableCell>
                            <Badge
                                variant={admin.isActive ? 'default' : 'secondary'}
                                className={cn({
                                'bg-green-500 text-white': admin.isActive,
                                'bg-gray-500 text-white': !admin.isActive,
                                })}
                            >
                                {admin.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleAdminStatus(admin)}
                                disabled={admin.id === user?.uid}
                            >
                                {admin.isActive ? (
                                <ShieldOff className="h-4 w-4 text-red-600" />
                                ) : (
                                <ShieldCheck className="h-4 w-4 text-green-600" />
                                )}
                                <span className="sr-only">
                                {admin.isActive ? 'Deactivate' : 'Activate'}
                                </span>
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell
                            colSpan={5}
                            className="py-8 text-center text-muted-foreground"
                        >
                        No administrators found. Add one to get started.
                        </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>

            <Card className="shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Manage Sellers</CardTitle>
                    <CardDescription>
                    View, edit, or create new course sellers.
                    </CardDescription>
                </div>
                <Dialog
                    open={isSellerDialogOpen}
                    onOpenChange={setIsSellerDialogOpen}
                >
                    <DialogTrigger asChild>
                    <Button onClick={openNewSellerDialog}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Create Seller
                    </Button>
                    </DialogTrigger>
                    <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                        {editingSeller ? 'Edit Seller' : 'Create New Seller'}
                        </DialogTitle>
                        <DialogDescription>
                        {editingSeller
                            ? 'Update the details for this seller.'
                            : 'Fill out the details for the new course seller.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...sellerForm}>
                        <form
                        onSubmit={sellerForm.handleSubmit(onSellerSubmit)}
                        className="grid gap-4 py-4"
                        >
                        <FormField
                            control={sellerForm.control}
                            name="name"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Course Name</FormLabel>
                                <FormControl>
                                <Input
                                    placeholder="e.g. Pine Valley Golf Club"
                                    {...field}
                                />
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
                                    <Input
                                    type="number"
                                    step="any"
                                    placeholder="39.90"
                                    {...field}
                                    />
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
                                    <Input
                                    type="number"
                                    step="any"
                                    placeholder="-74.92"
                                    {...field}
                                    />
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
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Course Name</TableHead>
                        <TableHead>Seller ID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {isLoading ? (
                        <TableRow>
                        <TableCell colSpan={4} className="text-center">
                            <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                        </TableRow>
                    ) : sellers && sellers.length > 0 ? (
                        sellers.map((seller) => (
                        <TableRow key={seller.id}>
                            <TableCell className="font-medium">{seller.name}</TableCell>
                            <TableCell>
                            <code>{seller.id}</code>
                            </TableCell>
                            <TableCell>
                            <Badge
                                className={cn({
                                'bg-green-500 text-white': seller.status === 'active',
                                'bg-gray-500 text-white':
                                    seller.status === 'inactive',
                                })}
                            >
                                {seller.status === 'active' ? 'Active' : 'Inactive'}
                            </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                            <AlertDialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                        onClick={() => openEditSellerDialog(seller)}
                                    >
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem
                                        className="text-red-600"
                                        onSelect={(e) => e.preventDefault()}
                                        >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the seller
                                        <span className="font-bold"> {seller.name}</span>.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteSeller(seller.id)}>
                                        Continue
                                    </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell
                            colSpan={4}
                            className="py-8 text-center text-muted-foreground"
                        >
                            No sellers found. Add one to get started.
                        </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>

            <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
                <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle>Manage Users</CardTitle>
                    <CardDescription>
                    Create, view, and manage all registered users in the application.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex justify-end">
                        <Button onClick={() => setIsUserDialogOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add User
                        </Button>
                    </div>
                    <Separator />
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Course</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                    {isLoading ? (
                        <TableRow>
                        <TableCell colSpan={6} className="text-center">
                            <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                        </TableRow>
                    ) : usersWithCourseNames.length > 0 ? (
                        usersWithCourseNames.map((user) => (
                        <TableRow key={user.uid}>
                            <TableCell className="font-medium">
                            {user.courseName}
                            </TableCell>
                            <TableCell>
                            {user.email}
                            </TableCell>
                            <TableCell>{user.role}</TableCell>
                            <TableCell>
                            {user.firstName} {user.lastName}
                            </TableCell>
                            <TableCell>
                            <Badge
                                className={cn({
                                'bg-green-500 text-white': user.status === 'active',
                                'bg-gray-500 text-white': user.status === 'inactive',
                                })}
                            >
                                {user.status === 'active' ? 'Active' : 'Inactive'}
                            </Badge>
                            </TableCell>
                            <TableCell className="text-right">

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => openEditUserDialog(user)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        <span>Edit</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => sendResetEmail(user.email)}>
                                        <KeyRound className="mr-2 h-4 w-4" />
                                        <span>Send Password Reset</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleUserStatus(user)}>
                                        {user.status === 'active' ? (
                                        <ShieldOff className="mr-2 h-4 w-4" />
                                        ) : (
                                        <ShieldCheck className="mr-2 h-4 w-4" />
                                        )}
                                        <span>{user.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem
                                        className="text-red-600"
                                        onSelect={(e) => {
                                            e.preventDefault();
                                            openDeleteUserDialog(user);
                                        }}
                                        >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete User
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                                No users found in the database. Add one to get started.
                            </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                    </Table>
                </CardContent>
                </Card>

                <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
                    <DialogDescription>
                    {editingUser ? 'Update the details for this user.' : 'Fill out the form to add a new user.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...userForm}>
                    <form
                        onSubmit={userForm.handleSubmit(onUserSubmit)}
                        className="space-y-6 py-4"
                    >
                        <div className="grid grid-cols-1 gap-6">
                        <FormField
                            control={userForm.control}
                            name="courseId"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Course Name</FormLabel>
                                <Select
                                onValueChange={field.onChange}
                                value={field.value}
                                disabled={isSubmittingUser}
                                >
                                <FormControl>
                                    <SelectTrigger>
                                    <SelectValue placeholder="Select a course" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {sellers?.map((seller) => (
                                    <SelectItem key={seller.id} value={seller.id}>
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
                            name="email"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>User Email</FormLabel>
                                <FormControl>
                                <Input placeholder="e.g. driver@pebble.com" {...field} disabled={!!editingUser || isSubmittingUser} />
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
                                <Select
                                onValueChange={field.onChange}
                                value={field.value}
                                disabled={isSubmittingUser}
                                >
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
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <FormField
                            control={userForm.control}
                            name="firstName"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>First Name</FormLabel>
                                <FormControl>
                                <Input placeholder="John" {...field} disabled={isSubmittingUser} />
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
                                <FormLabel>Last Name</FormLabel>                        <FormControl>
                                <Input placeholder="Doe" {...field} disabled={isSubmittingUser} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        </div>
                        <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsUserDialogOpen(false)} disabled={isSubmittingUser}>Cancel</Button>
                        <Button type="submit" disabled={isSubmittingUser}>
                            {isSubmittingUser && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {editingUser ? 'Save Changes' : 'Add User'}
                        </Button>
                        </DialogFooter>
                    </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteUserAlertOpen} onOpenChange={setIsDeleteUserAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the user profile for
                            <span className="font-bold"> {userToDelete?.email}</span>. Their login account must be managed separately in the Firebase Console.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteUser}>
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            </div>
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
  

    

    

    

    