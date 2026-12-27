import { z } from 'zod';

const MAX_USER_MESSAGE_LENGTH = 1000;
const MAX_ASSISTANT_MESSAGE_LENGTH = 6000;

const messageSchema = z
  .object({
    role: z.enum(['user', 'assistant'], {
      error: 'Message role must be "user" or "assistant".',
    }),
    content: z
      .string({ error: 'Message content is required.' })
      .trim()
      .min(1, { error: 'Message cannot be empty.' }),
  })
  .superRefine((message, ctx) => {
    const limit =
      message.role === 'assistant'
        ? MAX_ASSISTANT_MESSAGE_LENGTH
        : MAX_USER_MESSAGE_LENGTH;

    if (message.content.length > limit) {
      ctx.addIssue({
        code: 'custom',
        path: ['content'],
        message: `${message.role === 'assistant' ? 'Assistant' : 'User'} message must be at most ${limit} characters.`,
      });
    }
  });

export const assistantChatSchema = z.object({
  messages: z
    .array(messageSchema, { error: 'Messages must be an array.' })
    .min(1, { error: 'Please enter a question.' })
    .max(20, { error: 'Conversation history cannot exceed 20 messages.' })
    .refine(
      (items) => items[items.length - 1]?.role === 'user',
      { error: 'The latest message must be from the user.' }
    ),
  includeContext: z.boolean().optional().default(true),
});
