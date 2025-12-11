'use server';

import { z } from 'zod';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

const userSchema = z.object({
    uid: z.string().optional(),
    email: z.string().email(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    role: z.enum(['Driver', 'Seller Admin']),
    sellerId: z.string().min(1),
    status: z.enum(['active', 'inactive']),
});

type UserFormData = z.infer<typeof userSchema>;


// Securely initialize Firebase Admin SDK
if (!admin.apps.length) {
    try {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(),
        });
    } catch (error) {
        console.error('Firebase admin initialization error:', error);
    }
}
const firestore = admin.firestore();
const auth = admin.auth();


export async function manageUser(
    data: UserFormData
): Promise<{ success: boolean; message: string; uid?: string }> {
    const validation = userSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, message: 'Invalid data provided.' };
    }

    const { uid, email, firstName, lastName, role, sellerId, status } = validation.data;
    let userId = uid;
    let isNewUser = false;

    try {
        // --- 1. Handle Authentication User ---
        if (userId) {
            // Update existing auth user if needed (e.g., email, disabled status)
            await auth.updateUser(userId, {
                email: email,
                disabled: status === 'inactive',
            });
        } else {
            // Create new auth user
            const newUserRecord = await auth.createUser({
                email: email,
                emailVerified: true, // Or send verification email
                // Generate a secure random password. User should reset it on first login.
                password: Math.random().toString(36).slice(-10), 
                displayName: `${firstName} ${lastName}`,
                disabled: status === 'inactive',
            });
            userId = newUserRecord.uid;
            isNewUser = true;
        }

        // --- 2. Handle Firestore User Profile ---
        const userDocRef = firestore.collection('users').doc(userId);
        const userProfile = {
            uid: userId,
            email,
            firstName,
            lastName,
            role,
            sellerId,
            status,
        };

        await userDocRef.set(userProfile, { merge: !isNewUser });

        return {
            success: true,
            message: `User successfully ${isNewUser ? 'created' : 'updated'}.`,
            uid: userId,
        };

    } catch (error: any) {
        console.error('Error in manageUser action:', error);
        
        // Provide more specific error messages
        if (error.code === 'auth/email-already-exists' && !uid) {
             return { success: false, message: 'A user with this email already exists. Please use a different email.' };
        }
        if (error.code === 'auth/invalid-email') {
            return { success: false, message: 'The email address is not valid.' };
        }
        
        return {
            success: false,
            message: error.message || 'An unexpected server error occurred.',
        };
    }
}
