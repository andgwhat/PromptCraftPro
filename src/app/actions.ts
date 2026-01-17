'use server';

import { aiAutoTagPrompt, AiAutoTagPromptInput, AiAutoTagPromptOutput } from '@/ai/flows/ai-auto-tag-prompt';
import { aiRefinePrompt, AiRefinePromptInput, AiRefinePromptOutput } from '@/ai/flows/ai-refine-prompt';

export async function getTagsForPrompt(
  input: AiAutoTagPromptInput
): Promise<AiAutoTagPromptOutput> {
  return await aiAutoTagPrompt(input);
}

export async function refinePrompt(
  input: AiRefinePromptInput
): Promise<AiRefinePromptOutput> {
  return await aiRefinePrompt(input);
}
