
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
      // This ensures the SDK is ready within the flow's execution context.
      if (!admin.apps.length) {
        admin.initializeApp();
      }
      const auth = admin.auth();
      const db = admin.firestore();

      let userRecord;
      
      try {
        // Check if a user with this email already exists in Firebase Auth.
        userRecord = await auth.getUserByEmail(input.email);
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

      // Create the user's profile document in Firestore.
      // Using set with merge:true prevents overwriting if a document somehow already exists,
      // while still creating it if it's missing.
      await userDocRef.set({
        uid,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
        courseId: input.courseId,
        status: 'active', // All new users default to 'active'.
      }, { merge: true });

      // Return a success response with the UID of the created/verified user.
      return { success: true, uid };

    } catch (error: any) {
      console.error('Error in createUserFlow:', error);
      let errorMessage = 'An unexpected server error occurred.';
      if (error.code === 'auth/email-already-exists') {
          errorMessage = 'A user with this email already exists in Firebase Authentication.';
      } else if (error.message) {
          errorMessage = error.message;
      }
      // Return a failure response with a specific error message.
      return { success: false, error: errorMessage };
    }
  }
);
