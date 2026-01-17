'use client';

import type { Prompt } from '@/lib/types';
import { mockPrompts } from '@/lib/data';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface PromptContextType {
  prompts: Prompt[];
  activePromptId: string | null;
  setActivePromptId: (id: string | null) => void;
  getPromptById: (id: string) => Prompt | undefined;
  updatePrompt: (updatedPromptData: Partial<Prompt> & { id: string }) => void;
  createNewPrompt: () => void;
}

const PromptContext = createContext<PromptContextType | undefined>(undefined);

export function PromptProvider({ children }: { children: ReactNode }) {
  const [prompts, setPrompts] = useState<Prompt[]>(mockPrompts);
  const [activePromptId, setActivePromptId] = useState<string | null>(mockPrompts[0]?.id || null);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

  const updatePrompt = useCallback((updatedPromptData: Partial<Prompt> & { id: string }) => {
    setPrompts(prevPrompts =>
      prevPrompts.map(p =>
        p.id === updatedPromptData.id ? { ...p, ...updatedPromptData, updatedAt: new Date().toISOString() } : p
      )
    );
  }, []);
  
  const createNewPrompt = useCallback(() => {
    const newPrompt: Prompt = {
      id: `prompt-${Date.now()}`,
      title: 'Untitled Prompt',
      content: '',
      category: 'Uncategorized',
      tags: [],
      isFavorite: false,
      isDeleted: false,
      isTemplate: false,
      userId: 'user-1',
      versions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPrompts(prev => [newPrompt, ...prev]);
    setActivePromptId(newPrompt.id);
  }, []);

  return (
    <PromptContext.Provider value={{ prompts, activePromptId, setActivePromptId, getPromptById, updatePrompt, createNewPrompt }}>
      {children}
    </PromptContext.Provider>
  );
}

export function usePrompts() {
  const context = useContext(PromptContext);
  if (context === undefined) {
    throw new Error('usePrompts must be used within a PromptProvider');
  }
  return context;
}
