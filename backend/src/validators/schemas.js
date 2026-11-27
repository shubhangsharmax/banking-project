import { z } from 'zod';
import { MAX_AMOUNT, MIN_AMOUNT, toDecimal } from '../utils/money.js';

export const emailSchema = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .min(3, 'Email is required.')
  .max(100, 'Email is too long.')
  .email('Enter a valid email address.');

export const nameSchema = z
  .string({ required_error: 'Full name is required.' })
  .trim()
  .min(2, 'Name must be at least 2 characters.')
  .max(100, 'Name must be 100 characters or fewer.');

export const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const amountSchema = z
  .union([z.string(), z.number()], { errorMap: () => ({ message: 'Enter a valid amount.' }) })
  .transform((value) => String(value).trim())
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), 'Enter a valid amount with up to 2 decimals.')
  .refine((value) => toDecimal(value).gte(MIN_AMOUNT), 'Amount must be at least ₹0.01.')
  .refine((value) => toDecimal(value).lte(MAX_AMOUNT), 'Amount exceeds the maximum allowed.')
  .transform((value) => toDecimal(value).toFixed(2));

export const descriptionSchema = z
  .string()
  .trim()
  .max(255, 'Description must be 255 characters or fewer.')
  .optional()
  .or(z.literal('').transform(() => undefined));

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, 'Invalid request key.')
  .max(64, 'Invalid request key.')
  .optional();

export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD date format.')
  .optional();

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.').max(200),
});

export const moneyOperationSchema = z.object({
  amount: amountSchema,
  description: descriptionSchema,
  idempotencyKey: idempotencyKeySchema,
});

export const transferSchema = z.object({
  receiverEmail: emailSchema,
  amount: amountSchema,
  description: descriptionSchema,
  idempotencyKey: idempotencyKeySchema,
});

export const transactionQuerySchema = z.object({
  search: z.string().trim().max(100).optional().or(z.literal('').transform(() => undefined)),
  type: z.enum(['deposit', 'withdrawal', 'transfer']).optional().or(z.literal('').transform(() => undefined)),
  status: z.enum(['completed', 'failed', 'pending']).optional().or(z.literal('').transform(() => undefined)),
  from: dateOnlySchema.or(z.literal('').transform(() => undefined)),
  to: dateOnlySchema.or(z.literal('').transform(() => undefined)),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'oldest', 'amount_desc', 'amount_asc']).default('newest'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const statementQuerySchema = transactionQuerySchema
  .omit({ page: true, limit: true })
  .extend({
    format: z.enum(['csv', 'pdf']).default('csv'),
  });

export const updateProfileSchema = z.object({
  name: nameSchema,
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long.')
    .regex(/^[0-9+\-() ]*$/, 'Enter a valid phone number.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  address: z
    .string()
    .trim()
    .max(255, 'Address must be 255 characters or fewer.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  email: emailSchema.optional(),
  currentPassword: z.string().max(200).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.').max(200),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm the new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'The new passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Choose a password different from your current password.',
    path: ['newPassword'],
  });

export const notificationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  unreadOnly: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .default(false),
});

export const adminCustomerQuerySchema = z.object({
  search: z.string().trim().max(100).optional().or(z.literal('').transform(() => undefined)),
  status: z.enum(['active', 'frozen']).optional().or(z.literal('').transform(() => undefined)),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const adminTransactionQuerySchema = transactionQuerySchema.extend({
  customerId: z.coerce.number().int().positive().optional(),
});

export const adminCustomerStatusSchema = z.object({
  status: z.enum(['active', 'frozen']),
});

export const lookupQuerySchema = z.object({
  email: emailSchema,
});
