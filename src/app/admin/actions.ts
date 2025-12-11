'use server';

import type { UserRole } from '@/lib/placeholder-data';
import * as admin from 'firebase-admin';

interface CreateUserInput {
  email: string;
  courseId: string;
  role: UserRole;
  firstName: string;
  lastName: string;
}

interface CreateUserResult {
  success: boolean;
  uid?: string;
  error?: string;
}

// Initialize Firebase Admin SDK only if it hasn't been initialized yet.
if (!admin.apps.length) {
  try {
    // This will use the service account credentials from the environment.
    admin.initializeApp();
  } catch (error: any) {
    console.error('Firebase Admin initialization error:', error.stack);
  }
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
      // If user exists, we'll just ensure their Firestore profile is correct. This is "self-healing".
    } catch (error: any) {
      // If the error code is 'auth/user-not-found', we can create a new user.
      if (error.code === 'auth/user-not-found') {
        const randomPassword = Math.random().toString(36).slice(-10); 
        userRecord = await auth.createUser({
          email,
          emailVerified: true, 
          password: randomPassword,
          displayName: `${firstName} ${lastName}`,
          disabled: false,
        });
        uid = userRecord.uid;
      } else {
        // If it's another auth error (e.g., invalid email format), re-throw it.
        throw error;
      }
    }
    
    // Once we have a UID (either from an existing or new user), create their Firestore profile.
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

    return { success: true, uid };

  } catch (error: any) {
    console.error('SERVER ACTION ERROR - createUser:', error);
    
    let errorMessage = 'An unexpected server error occurred.';
    if (error.code) { // Firebase errors have a 'code' property
        switch (error.code) {
            case 'auth/email-already-exists':
                // This case is handled by the self-healing logic, but we keep it as a fallback.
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
