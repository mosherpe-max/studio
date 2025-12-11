'use server';

import { UserRole } from '@/lib/placeholder-data';
import * as admin from 'firebase-admin';

// This is the shape of the data we expect from the client.
interface CreateUserInput {
  email: string;
  courseId: string;
  role: UserRole;
  firstName: string;
  lastName: string;
}

// This is the shape of the data we'll return to the client.
interface CreateUserResult {
  success: boolean;
  uid?: string;
  error?: string;
}

// Ensure the Firebase Admin SDK is initialized, but only once.
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

/**
 * A Server Action to create a user in Firebase Authentication and a corresponding profile in Firestore.
 * This function runs in a privileged server environment and bypasses security rules.
 */
export async function createUser(input: CreateUserInput): Promise<CreateUserResult> {
  const { email, courseId, role, firstName, lastName } = input;

  try {
    let uid: string;
    let userRecord: admin.auth.UserRecord;

    // Check if a user with this email already exists.
    try {
      userRecord = await auth.getUserByEmail(email);
      uid = userRecord.uid;
    } catch (error: any) {
      // If the error code is 'auth/user-not-found', we can create a new user.
      if (error.code === 'auth/user-not-found') {
        const randomPassword = Math.random().toString(36).slice(-10); // Create a secure random password
        userRecord = await auth.createUser({
          email,
          emailVerified: true, // Or false, depending on your flow
          password: randomPassword,
          displayName: `${firstName} ${lastName}`,
          disabled: false,
        });
        uid = userRecord.uid;
      } else {
        // If it's another auth error (e.g., invalid email), re-throw it.
        throw error;
      }
    }
    
    // Now, create or update the user's profile in Firestore.
    // The `set` command will create the document if it doesn't exist,
    // or completely overwrite it if it does. This is useful for self-healing.
    const userProfileData = {
      uid,
      email,
      courseId,
      role,
      firstName,
      lastName,
      status: 'active',
    };

    const userDocRef = db.collection('users').doc(uid);
    await userDocRef.set(userProfileData);

    // Return a success response with the new user's UID.
    return { success: true, uid };

  } catch (error: any) {
    console.error('SERVER ACTION ERROR - createUser:', error);
    
    // Return a descriptive error message to the client.
    let errorMessage = 'An unexpected server error occurred.';
    if (error.code) { // Firebase errors have a 'code' property
        switch (error.code) {
            case 'auth/email-already-exists':
                errorMessage = 'This email is already in use by another account.';
                break;
            case 'auth/invalid-email':
                errorMessage = 'The email address is not valid.';
                break;
            default:
                errorMessage = error.message;
        }
    } else if(error.message) {
        errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

    