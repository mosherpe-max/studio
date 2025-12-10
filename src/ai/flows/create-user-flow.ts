'use server';
/**
 * @fileOverview A server-side flow for creating Firebase users and profiles.
 * This flow uses the Firebase Admin SDK to securely create a user account
 * and a corresponding Firestore document without logging out the current admin.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import * as admin from 'firebase-admin';
import type { UserRole } from '@/lib/placeholder-data';

// Initialize Firebase Admin SDK if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

export const CreateUserInputSchema = z.object({
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  role: z.enum(['Driver', 'Seller']),
  courseId: z.string(),
});
export type CreateUserInput = z.infer<typeof CreateUserInputSchema>;

export const CreateUserOutputSchema = z.object({
  success: z.boolean(),
  uid: z.string().optional(),
  error: z.string().optional(),
});
export type CreateUserOutput = z.infer<typeof CreateUserOutputSchema>;

// Exported wrapper function to be called from the client
export async function createUser(input: CreateUserInput): Promise<CreateUserOutput> {
  return createUserFlow(input);
}

const createUserFlow = ai.defineFlow(
  {
    name: 'createUserFlow',
    inputSchema: CreateUserInputSchema,
    outputSchema: CreateUserOutputSchema,
  },
  async (input) => {
    try {
      let userRecord;
      let isNewUser = false;
      try {
        // Check if user already exists in Auth
        userRecord = await auth.getUserByEmail(input.email);
      } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
          // User does not exist, so create them in Auth
          userRecord = await auth.createUser({
            email: input.email,
            displayName: `${input.firstName} ${input.lastName}`,
            // We create the user with a strong random password.
            // The user must use the "Send Password Reset" feature to log in.
            password: Math.random().toString(36).slice(-10),
          });
          isNewUser = true;
        } else {
          // A different auth error occurred
          throw error;
        }
      }

      const { uid } = userRecord;
      const userDocRef = db.collection('users').doc(uid);
      const userDoc = await userDocRef.get();

      // Create Firestore profile only if it doesn't already exist
      if (!userDoc.exists) {
        await userDocRef.set({
          uid,
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          courseId: input.courseId,
          status: 'active', // Default status for new users
        });
      } else if (isNewUser) {
        // This is an unlikely edge case where an auth user was created but the Firestore
        // doc already existed for that UID. We can ignore it or update the doc.
        // For now, we'll assume the existing doc is fine.
      }
      
      return { success: true, uid };

    } catch (error: any) {
      console.error('Error in createUserFlow:', error);
      let errorMessage = 'An unexpected server error occurred.';
      if (error.code === 'auth/email-already-exists') {
          errorMessage = 'A user with this email already exists in Firebase Authentication.';
      } else if (error.message) {
          errorMessage = error.message;
      }
      return { success: false, error: errorMessage };
    }
  }
);
