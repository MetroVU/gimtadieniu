import { z } from 'zod';

// Sanitize string input - remove potential XSS
export function sanitizeString(str: string): string {
  return str
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

// Email validation schema
export const emailSchema = z
  .string()
  .email('Invalid email address')
  .max(255, 'Email too long')
  .transform(sanitizeString);

// Name validation schema
export const nameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(100, 'Name too long')
  .transform(sanitizeString);

// Password validation schema
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

// Date validation schema
export const birthdaySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format')
  .refine((date) => {
    const parsed = new Date(date);
    const now = new Date();
    return parsed < now;
  }, 'Birthday must be in the past');

// Group name validation
export const groupNameSchema = z
  .string()
  .min(1, 'Group name is required')
  .max(100, 'Group name too long')
  .transform(sanitizeString);

// Member creation schema
export const createMemberSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  birthday: birthdaySchema,
});

// Group creation schema
export const createGroupSchema = z.object({
  name: groupNameSchema,
});

// Login schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

// Signup schema
export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: nameSchema,
});

// Validate UUID
export const uuidSchema = z
  .string()
  .uuid('Invalid ID format');
