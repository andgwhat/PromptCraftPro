'use client';

import type { Prompt } from '@/lib/types';
import { mockPrompts } from '@/lib/data';
import { createContext, useCallback, useContext, useState, type ReactNode, useEffect } from 'react';
import { useUser } from '@/firebase';

interface PromptContextType {
  prompts: Prompt[];
  activePromptId: string | null;
  setActivePromptId: (id: string | null) => void;
  getPromptById: (id: string) => Prompt | undefined;
  updatePrompt: (updatedPromptData: Partial<Prompt> & { id: string }) => void;
  createNewPrompt: () => void;
  filterTag: string | null;
  setFilterTag: (tag: string | null) => void;
  categories: string[];
}

const PromptContext = createContext<PromptContextType | undefined>(undefined);

const PROMPT_CATEGORIES = ["Marketing", "Code", "Image Generation", "Writing", "SEO", "Productivity", "Uncategorized", "Other"];

export function PromptProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      // For now, we'll continue to use mock prompts but in a real app
      // you would fetch prompts for the logged-in user from Firestore.
      // We will also add the mock prompts to the user's prompts if they are logged in.
      const userPrompts = mockPrompts.map(p => ({...p, userId: user.uid}));
      setPrompts(userPrompts);
      if (userPrompts.length > 0) {
        setActivePromptId(userPrompts[0]?.id || null);
      }
    } else {
      setPrompts([]);
      setActivePromptId(null);
    }
  }, [user]);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

  const updatePrompt = useCallback((updatedPromptData: Partial<Prompt> & { id: string }) => {
    setPrompts(prevPrompts =>
      prevPrompts.map(p =>
        p.id === updatedPromptData.id ? { ...p, ...updatedPromptData, updatedAt: new Date().toISOString() } : p
      )
    );
  }, []);
  
  const createNewPrompt = useCallback(() => {
    if (!user) {
      // Or maybe prompt to login
      console.log("Please log in to create a new prompt.");
      return;
    }
    const newPrompt: Prompt = {
      id: `prompt-${Date.now()}`,
      title: 'Untitled Prompt',
      content: '',
      category: 'Uncategorized',
      tags: [],
      isFavorite: false,
      isDeleted: false,
      isTemplate: false,
      userId: user.uid,
      versions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPrompts(prev => [newPrompt, ...prev]);
    setActivePromptId(newPrompt.id);
  }, [user]);

  const value = {
    prompts,
    activePromptId,
    setActivePromptId,
    getPromptById,
    updatePrompt,
    createNewPrompt,
    filterTag,
    setFilterTag,
    categories: PROMPT_CATEGORIES,
  };

  return (
    <PromptContext.Provider value={value}>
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
