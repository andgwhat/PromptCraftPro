'use client';

import type { Prompt } from '@/lib/types';
import { mockPrompts } from '@/lib/data';
import { createContext, useCallback, useContext, useState, type ReactNode, useEffect, useMemo } from 'react';
import { useUser } from '@/firebase';

interface PromptContextType {
  prompts: Prompt[];
  displayedPrompts: Prompt[];
  activePromptId: string | null;
  setActivePromptId: (id: string | null) => void;
  getPromptById: (id: string) => Prompt | undefined;
  updatePrompt: (updatedPromptData: Partial<Prompt> & { id: string }) => void;
  createNewPrompt: () => void;
  filterTag: string | null;
  setFilterTag: (tag: string | null) => void;
  categories: string[];
  addCategory: (category: string) => void;
  view: string;
  setView: (view: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const PromptContext = createContext<PromptContextType | undefined>(undefined);

const INITIAL_CATEGORIES = ["Marketing", "Code", "Image Generation", "Writing", "SEO", "Productivity", "Other"];

export function PromptProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [view, setView] = useState<string>('All Prompts');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (user) {
      const userPrompts = mockPrompts.map(p => ({...p, userId: user.uid}));
      setPrompts(userPrompts);
      const promptCategories = [...new Set(userPrompts.map(p => p.category).filter(Boolean) as string[])];
      setCategories(prev => [...new Set([...prev, ...promptCategories, 'Uncategorized'])]);

      if (userPrompts.length > 0) {
        setActivePromptId(userPrompts.find(p => !p.isDeleted)?.id || null);
      }
    } else {
      setPrompts([]);
      setActivePromptId(null);
      setCategories(INITIAL_CATEGORIES);
    }
  }, [user]);

  const addCategory = useCallback((newCategory: string) => {
    if (newCategory && !categories.includes(newCategory)) {
        setCategories(prev => [...prev, newCategory]);
    }
  }, [categories]);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

  const updatePrompt = useCallback((updatedPromptData: Partial<Prompt> & { id: string }) => {
    setPrompts(prevPrompts => {
        const newPrompts = prevPrompts.map(p =>
            p.id === updatedPromptData.id ? { ...p, ...updatedPromptData, updatedAt: new Date().toISOString() } : p
        );

        if (updatedPromptData.isDeleted && activePromptId === updatedPromptData.id) {
            const nextPromptToShow = newPrompts.find(p => !p.isDeleted);
            setActivePromptId(nextPromptToShow?.id || null);
        }
        
        return newPrompts;
    });
  }, [activePromptId]);
  
  const createNewPrompt = useCallback(() => {
    if (!user) {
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
    setView('All Prompts');
  }, [user]);

  const displayedPrompts = useMemo(() => {
    let filteredPrompts = prompts;

    if (view === 'Trash') {
        filteredPrompts = prompts.filter(p => p.isDeleted);
    } else {
        filteredPrompts = prompts.filter(p => !p.isDeleted);
        if (view === 'Favorites') {
            filteredPrompts = filteredPrompts.filter(p => p.isFavorite);
        } else if (view === 'Templates') {
            filteredPrompts = filteredPrompts.filter(p => p.isTemplate);
        } else if (view !== 'All Prompts') {
            filteredPrompts = filteredPrompts.filter(p => p.category === view);
        }
    }

    if (searchQuery) {
        filteredPrompts = filteredPrompts.filter(p => 
            p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.content.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    if (filterTag) {
        return filteredPrompts.filter(p => p.tags.includes(filterTag));
    }

    return filteredPrompts;
  }, [prompts, view, filterTag, searchQuery]);


  const value = {
    prompts,
    displayedPrompts,
    activePromptId,
    setActivePromptId,
    getPromptById,
    updatePrompt,
    createNewPrompt,
    filterTag,
    setFilterTag,
    categories,
    addCategory,
    view,
    setView,
    searchQuery,
    setSearchQuery,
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
