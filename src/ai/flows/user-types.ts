import { z } from 'genkit';
import type { UserRole as AppUserRole } from '@/lib/placeholder-data';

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

export type UserRole = AppUserRole;
