import { z } from 'zod';

export const contextSchema = z.object({
  product: z.string().min(1).nullable().optional(),
  issue: z.string().min(1).nullable().optional(),
  urgency: z.enum(['low', 'medium', 'high']).nullable().optional(),
  ticketId: z.string().min(1).nullable().optional(),
  state: z
    .enum(['greeting', 'collecting_product', 'collecting_issue', 'collecting_urgency', 'confirming', 'complete'])
    .optional(),
});

export const createSessionResponseSchema = z.object({ sessionId: z.string().uuid() });

export const postMessageRequestSchema = z.object({
  sessionId: z.string().uuid(),
  message: z.string(),
  context: contextSchema.partial().optional(),
});

export type PostMessageRequest = z.infer<typeof postMessageRequestSchema>;


