'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AiRefinePromptInputSchema = z.object({
  promptContent: z.string().describe('The content of the prompt to refine.'),
});
export type AiRefinePromptInput = z.infer<typeof AiRefinePromptInputSchema>;

const AiRefinePromptOutputSchema = z.object({
  refinedContent: z.string().describe('The refined and improved prompt content.'),
  reasoning: z.string().describe('A brief explanation of the changes made and why they improve the prompt.'),
});
export type AiRefinePromptOutput = z.infer<typeof AiRefinePromptOutputSchema>;

export async function aiRefinePrompt(input: AiRefinePromptInput): Promise<AiRefinePromptOutput> {
  return aiRefinePromptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiRefinePromptPrompt',
  input: { schema: AiRefinePromptInputSchema },
  output: { schema: AiRefinePromptOutputSchema },
  prompt: `You are an AI expert in crafting and refining prompts for large language models. Your task is to analyze the user's prompt and improve it for clarity, specificity, and effectiveness.

Analyze the following prompt and provide a refined version along with your reasoning. Return a JSON object with 'refinedContent' and 'reasoning'.

Prompt to refine:
\`\`\`
{{{promptContent}}}
\`\`\`
`,
});

const aiRefinePromptFlow = ai.defineFlow(
  {
    name: 'aiRefinePromptFlow',
    inputSchema: AiRefinePromptInputSchema,
    outputSchema: AiRefinePromptOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
