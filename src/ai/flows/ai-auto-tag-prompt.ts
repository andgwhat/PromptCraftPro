'use server';

/**
 * @fileOverview An AI agent to automatically tag prompts.
 *
 * - aiAutoTagPrompt - A function that handles the prompt tagging process.
 * - AiAutoTagPromptInput - The input type for the aiAutoTagPrompt function.
 * - AiAutoTagPromptOutput - The return type for the aiAutoTagPrompt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiAutoTagPromptInputSchema = z.object({
  promptContent: z.string().describe('The content of the prompt to tag.'),
});
export type AiAutoTagPromptInput = z.infer<typeof AiAutoTagPromptInputSchema>;

const AiAutoTagPromptOutputSchema = z.object({
  tags: z.array(z.string()).describe('An array of tags generated for the prompt.'),
});
export type AiAutoTagPromptOutput = z.infer<typeof AiAutoTagPromptOutputSchema>;

export async function aiAutoTagPrompt(input: AiAutoTagPromptInput): Promise<AiAutoTagPromptOutput> {
  return aiAutoTagPromptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiAutoTagPromptPrompt',
  input: {schema: AiAutoTagPromptInputSchema},
  output: {schema: AiAutoTagPromptOutputSchema},
  prompt: `You are an AI expert in prompt categorization. Your job is to analyze the content of a prompt and suggest relevant tags.

Analyze the following prompt content and generate a JSON array of tags that best describe the prompt. Return ONLY the JSON array.

Prompt Content: {{{promptContent}}}`,
});

const aiAutoTagPromptFlow = ai.defineFlow(
  {
    name: 'aiAutoTagPromptFlow',
    inputSchema: AiAutoTagPromptInputSchema,
    outputSchema: AiAutoTagPromptOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
