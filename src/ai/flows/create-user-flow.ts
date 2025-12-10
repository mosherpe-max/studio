
'use server';
/**
 * @fileOverview A server-side flow for creating Firebase users and profiles.
 * This flow uses the Firebase Admin SDK to securely create a user account
 * and a corresponding Firestore document without logging out the current admin.
 */

import { ai } from '@/ai/genkit';
import * as admin from 'firebase-admin';
import { CreateUserInputSchema, CreateUserOutputSchema, type CreateUserInput, type CreateUserOutput } from './user-types';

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
      // Initialize Firebase Admin SDK if not already initialized.
      // In a managed environment, initializeApp() discovers credentials automatically.
      if (!admin.apps.length) {
        admin.initializeApp();
      }
      const auth = admin.auth();
      const db = admin.firestore();

      let userRecord;
      
      try {
        // Check if a user with this email already exists in Firebase Auth.
        userRecord = await auth.getUserByEmail(input.email);
        // If user exists, we will just ensure their Firestore profile is correct.
      } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
          // If the user does not exist, create them in Firebase Authentication.
          userRecord = await auth.createUser({
            email: input.email,
            displayName: `${input.firstName} ${input.lastName}`,
            // A temporary random password is created. The user will need to use
            // the "reset password" flow to log in for the first time.
            password: Math.random().toString(36).slice(-10),
          });
        } else {
          // If another auth-related error occurs, re-throw it to be caught by the outer block.
          throw error;
        }
      }

      // At this point, userRecord is guaranteed to be a valid Firebase Auth user record.
      const { uid } = userRecord;
      const userDocRef = db.collection('users').doc(uid);

      // Create or update the user's profile document in Firestore.
      await userDocRef.set({
        uid,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
        courseId: input.courseId,
        status: 'active', // All new or updated users are set to 'active'.
      });

      // Return a success response with the UID of the created/verified user.
      return { success: true, uid };

    } catch (error: any) {
      console.error('Error in createUserFlow:', error);
      // Return a failure response with a specific error message.
      return { success: false, error: error.message || 'An unexpected server error occurred.' };
    }
  }
);
