
'use client';

import { useState, useEffect } from 'react';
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
import {
  UserProfile,
  UserRole,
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
import { useUser, useFirestore, useCollection, useMemoFirebase, useAuth } from '@/firebase';
import { useRouter } from 'next/navigation';
import { collection, doc, getDoc, getDocs, query, limit, deleteDoc } from 'firebase/firestore';
import {
  updateDocumentNonBlocking,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import type { Seller } from '@/lib/placeholder-data';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';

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

function AdminDashboardContent() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<'loading' | 'admin' | 'no-admin' | 'first-admin'>('loading');
  
  const [isSellerDialogOpen, setIsSellerDialogOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null);
  const [isKoopAdminDialogOpen, setIsKoopAdminDialogOpen] = useState(false);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithCourse | null>(null);

  useEffect(() => {
    async function checkAdminStatus() {
      if (isUserLoading) return;
      if (!user) {
        // No user is logged in, redirect to the login page.
        router.push('/admin/login');
        return;
      }
      if (!firestore) {
        setAuthStatus('no-admin');
        toast({
            variant: "destructive",
            title: "Error",
            description: "Firestore service is not available.",
        });
        return;
      }
      
      try {
        // First, check if the current user is an admin.
        const adminDocRef = doc(firestore, 'roles_koop_admin', user.uid);
        const docSnap = await getDoc(adminDocRef);

        if (docSnap.exists()) {
          // User is a confirmed admin.
          setAuthStatus('admin');
        } else {
          // User is not an admin. Check if they should be the first one.
          const rolesCollectionRef = collection(firestore, 'roles_koop_admin');
          const q = query(rolesCollectionRef, limit(1));
          const collectionSnap = await getDocs(q);

          if (collectionSnap.empty) {
            // No admins exist at all, this user can become the first.
            setAuthStatus('first-admin');
          } else {
            // Admins exist, but this user is not one of them.
            setAuthStatus('no-admin');
          }
        }
      } catch (error) {
        console.error("Permission check failed:", error);
        setAuthStatus('no-admin'); // Default to no-admin on error
      }
    }
    checkAdminStatus();
  }, [user, firestore, isUserLoading, router, toast]);


  const adminRolesQuery = useMemoFirebase(() => {
    if (firestore && authStatus === 'admin') {
      return collection(firestore, 'roles_koop_admin');
    }
    return null;
  }, [firestore, authStatus]);
  const { data: koopAdmins, isLoading: isAdminRolesLoading } = useCollection<KoopAdmin>(adminRolesQuery);

  const sellersQuery = useMemoFirebase(() => {
    if (firestore && authStatus === 'admin') {
      return collection(firestore, 'sellers');
    }
    return null;
  }, [firestore, authStatus]);
  const { data: sellers, isLoading: isSellersLoading } = useCollection<Seller>(sellersQuery);
  
  const usersQuery = useMemoFirebase(() => {
    if (firestore && authStatus === 'admin') {
      return collection(firestore, 'users');
    }
    return null;
  }, [firestore, authStatus]);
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
    if (isKoopAdminDialogOpen && user && authStatus === 'first-admin') {
      adminForm.reset({
        uid: user.uid,
        email: user.email || '',
        firstName: '',
        lastName: '',
      });
    } else if (!isKoopAdminDialogOpen) {
      adminForm.reset({ uid: '', email: '', firstName: '', lastName: '' });
    }
  }, [isKoopAdminDialogOpen, user, authStatus, adminForm]);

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
  
    if (editingSeller) {
      // Update existing seller
      const sellerRef = doc(firestore, 'sellers', editingSeller.id);
      updateDocumentNonBlocking(sellerRef, sellerData);
      toast({ title: 'Seller Updated', description: `${values.name} has been updated.` });
    } else {
      // Create new seller with sequential ID
      const currentSellers = sellers || [];
      const highestId = currentSellers.reduce((maxId, seller) => {
        const currentId = parseInt(seller.id, 10);
        return !isNaN(currentId) && currentId > maxId ? currentId : maxId;
      }, 0);
      const nextId = String(highestId + 1);
  
      // Create a document reference with the new sequential ID
      const newDocRef = doc(firestore, 'sellers', nextId);
      
      // The document data must also contain the ID to be read back consistently
      const newSellerData = { ...sellerData, id: nextId };
  
      // Set the document with the specific ID
      setDocumentNonBlocking(newDocRef, newSellerData, { merge: false });
      
      toast({ title: 'Seller Created', description: `${values.name} has been added with ID ${nextId}.` });
    }
  
    sellerForm.reset();
    setIsSellerDialogOpen(false);
    setEditingSeller(null);
  }

  function deleteSeller(sellerId: string) {
    if (!firestore) return;
    const sellerRef = doc(firestore, 'sellers', sellerId);
    deleteDocumentNonBlocking(sellerRef);
    toast({
      title: 'Seller Deleted',
      description: 'The seller has been permanently removed.',
      variant: 'destructive',
    });
  }

  async function onUserSubmit(values: z.infer<typeof userSchema>) {
    if (!firestore || !auth) {
        toast({ variant: 'destructive', title: 'Error', description: 'Services not initialized.' });
        return;
    }
    const adminUser = auth.currentUser;
    if (!adminUser) {
        toast({ variant: 'destructive', title: 'Authentication Error', description: 'You must be logged in as an admin.' });
        return;
    }

    if (editingUser) {
        // Update user profile in Firestore
        const userRef = doc(firestore, 'users', editingUser.uid);
        const updatedProfile: Partial<UserProfile> = {
            courseId: values.courseId,
            role: values.role as UserRole,
            firstName: values.firstName,
            lastName: values.lastName,
        };
        updateDocumentNonBlocking(userRef, updatedProfile);
        toast({ title: 'User Updated', description: `${values.firstName} ${values.lastName}'s details have been updated.` });

    } else {
        const tempPassword = Math.random().toString(36).slice(-16);
        try {
             const userCredential = await createUserWithEmailAndPassword(auth, values.email, tempPassword);
             const newUser = userCredential.user;

            const userProfile: UserProfile = {
                uid: newUser.uid,
                email: values.email,
                courseId: values.courseId,
                role: values.role as UserRole,
                firstName: values.firstName,
                lastName: values.lastName,
                status: 'active',
            };

            const newUserRef = doc(firestore, 'users', newUser.uid);
            // This needs to use setDoc, not setDocumentNonBlocking, to await the result before proceeding
            await setDoc(newUserRef, userProfile);
            
            toast({
                title: 'User Profile Created',
                description: `Please send a password reset email to ${values.email} to complete setup.`,
            });
            
        } catch (error) {
            let description = 'An unexpected error occurred.';
            if (error instanceof FirebaseError) {
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        description = 'This email is already associated with an account.';
                        break;
                    case 'auth/invalid-email':
                        description = 'The email address is not valid.';
                        break;
                    case 'auth/weak-password':
                        description = 'The password is too weak.';
                        break;
                    default:
                        description = error.message || 'Failed to create user in Authentication.';
                }
            }
            toast({ variant: 'destructive', title: 'Creation Failed', description });
            return; // Stop execution on failure
        } finally {
             // IMPORTANT: Re-authenticate the admin user. This is a workaround for client-side user creation.
             if (auth.currentUser?.email !== adminUser.email) {
                // This is a simplified re-login. A real app would securely manage credentials.
                // For this prototype, we assume the admin's original credentials are not available
                // and they might need to log in again if their session is lost.
                // A better flow would be to refresh the token if possible.
                await auth.updateCurrentUser(adminUser);
            }
        }
    }

    userForm.reset();
    setIsUserDialogOpen(false);
    setEditingUser(null);
  }

  
  function openEditUserDialog(user: UserWithCourse) {
    setEditingUser(user);
    const selectedSeller = sellers?.find(s => s.id === user.courseId);
    userForm.reset({
      uid: user.uid,
      email: user.email,
      courseId: selectedSeller?.id || '',
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    });
    setIsUserDialogOpen(true);
  }

  function toggleUserStatus(user: UserProfile) {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', user.uid);
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    updateDocumentNonBlocking(userRef, { status: newStatus });
    toast({
        title: 'User Status Updated',
        description: `${user.firstName} is now ${newStatus}.`
    });
  }

  function deleteUser(userToDelete: UserProfile) {
    if (!firestore || !auth) return;
    
    // Note: Deleting from Auth is a sensitive operation and ideally done on a backend.
    // This implementation attempts it from the client but may run into permission issues
    // if the admin user does not have sufficient privileges to delete other users.
    // A Cloud Function is the recommended, more secure approach for this.
    
    const userRef = doc(firestore, 'users', userToDelete.uid);
    
    // First, delete the Firestore document.
    deleteDocumentNonBlocking(userRef);

    // This part is for show in the prototype, as client-side deletion of other users is not typically allowed.
    // In a real app, a Cloud Function would be triggered by the Firestore document deletion
    // to handle the Auth user deletion.
    
    toast({
      title: 'User Profile Deleted',
      description: `The user profile for ${userToDelete.email} has been removed from the database. Auth user deletion would require a backend function.`,
      variant: 'destructive',
    });
  }

  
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

  function onAdminSubmit(values: z.infer<typeof adminSchema>) {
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
    setDocumentNonBlocking(newAdminRef, adminData, { merge: true });
    toast({
      title: 'Koop Admin Added',
      description: `${values.firstName} ${values.lastName} is now an admin.`,
    });
    adminForm.reset();
    setIsKoopAdminDialogOpen(false);
    // After creating the first admin, transition their status to 'admin'
    if (authStatus === 'first-admin') {
      setTimeout(() => {
        setAuthStatus('admin');
      }, 1500); // Give Firestore a moment to sync
    }
  }

  function toggleAdminStatus(admin: KoopAdmin) {
    if (!firestore) return;
    const adminRef = doc(firestore, 'roles_koop_admin', admin.id);
    const newStatus = !admin.isActive;
    updateDocumentNonBlocking(adminRef, { isActive: newStatus });
    toast({
      title: `Admin Status Updated`,
      description: `${admin.firstName}'s account is now ${newStatus ? 'active' : 'inactive'}.`,
    });
  }

  if (authStatus === 'loading' || isUserLoading) {
    return (
      <div className="flex h-[calc(100vh-10rem)] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4">Verifying permissions...</p>
      </div>
    );
  }

  if (authStatus === 'first-admin') {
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
                <Button size="lg" onClick={() => setIsKoopAdminDialogOpen(true)}>Get Started</Button>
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
            <Button asChild className="mt-4" onClick={() => router.push('/admin/login')}>
              <span>Go to Login</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const usersWithCourseNames: UserWithCourse[] = (users && sellers ? users
    .map((user) => {
      const seller = sellers.find((s) => String(s.id) === String(user.courseId));
      return { ...user, courseName: seller?.name || 'Unknown Course' };
    })
    .sort((a, b) => {
      const courseCompare = a.courseName.localeCompare(b.courseName);
      if (courseCompare !== 0) return courseCompare;
      return a.lastName.localeCompare(b.lastName);
    }) : []);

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
                {isAdminRolesLoading ? (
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
                {isSellersLoading ? (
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
                Create new users and assign them to a course.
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
                {isUsersLoading ? (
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
                        <AlertDialog>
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
                                    onSelect={(e) => e.preventDefault()}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete User
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the user account for
                                    <span className="font-bold"> {user.email}</span>.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteUser(user)}>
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
                        <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                            No users found. Add one to get started.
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
                            defaultValue={field.value}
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
                            <Input placeholder="e.g. driver@pebble.com" {...field} disabled={!!editingUser} />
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
                            defaultValue={field.value}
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
                          <FormLabel>Last Name</FormLabel>                        <FormControl>
                            <Input placeholder="Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsUserDialogOpen(false)}>Cancel</Button>
                    <Button type="submit">
                      {editingUser ? 'Save Changes' : 'Add User'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  // This wrapper component ensures that the hooks are used within the client boundary.
  // The AdminDashboardContent component handles all the complex logic.
  return <AdminDashboardContent />;
}

    