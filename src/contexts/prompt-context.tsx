'use client';

import type { Prompt } from '@/lib/types';
import { mockPrompts } from '@/lib/data';
import { createContext, useCallback, useContext, useState, type ReactNode, useEffect, useMemo } from 'react';
import { useUser } from '@/firebase';

interface CategoryNode {
  name: string;
  subCategories: string[];
}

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
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  categoryTree: CategoryNode[];
  view: string;
  setView: (view: string) => void;
  activeSubCategory: string | null;
  setActiveSubCategory: (subCategory: string | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const PromptContext = createContext<PromptContextType | undefined>(undefined);

const INITIAL_CATEGORIES = ["Marketing", "Code", "Image Generation", "Writing", "SEO", "Productivity", "Other"];
const GUEST_PROMPTS_KEY = 'promptCraftPro_guestPrompts';


export function PromptProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [view, _setView] = useState<string>('All Prompts');
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const setView = useCallback((newView: string) => {
    _setView(newView);
    setActiveSubCategory(null);
  }, []);

  useEffect(() => {
    let loadedPrompts: Prompt[] = [];
    if (user) {
      // NOTE: In a real app, this would fetch from Firestore.
      // For now, we'll use mock prompts and assign the current user's ID.
      loadedPrompts = mockPrompts.map(p => ({...p, userId: user.uid, subCategory: p.subCategory || undefined}));
    } else {
      // Guest user: load from localStorage or use mock prompts as a default.
      try {
        const guestPromptsJson = localStorage.getItem(GUEST_PROMPTS_KEY);
        if (guestPromptsJson) {
          loadedPrompts = JSON.parse(guestPromptsJson);
        } else {
          // No prompts in localStorage, so use mocks without a userId.
          loadedPrompts = mockPrompts.map(p => ({...p, userId: undefined, subCategory: p.subCategory || undefined}));
        }
      } catch (error) {
        console.error("Failed to load guest prompts:", error);
        loadedPrompts = mockPrompts.map(p => ({...p, userId: undefined, subCategory: p.subCategory || undefined}));
      }
    }
    
    setPrompts(loadedPrompts);
    const promptCategories = [...new Set(loadedPrompts.map(p => p.category).filter(Boolean) as string[])];
    setCategories(prev => [...new Set([...prev, ...promptCategories, 'Uncategorized'])]);

    if (loadedPrompts.length > 0) {
      const firstPrompt = loadedPrompts.find(p => !p.isDeleted)
      if (firstPrompt) {
        setActivePromptId(firstPrompt.id);
        _setView(firstPrompt.category || 'All Prompts');
      }
    } else {
      setActivePromptId(null);
    }
    setIsInitialLoad(false);

  }, [user]);

  // Save prompts to localStorage for guest users
  useEffect(() => {
    if (!user && !isInitialLoad) {
      try {
        localStorage.setItem(GUEST_PROMPTS_KEY, JSON.stringify(prompts));
      } catch (error) {
        console.error("Failed to save guest prompts:", error);
      }
    }
  }, [prompts, user, isInitialLoad]);

  const categoryTree = useMemo<CategoryNode[]>(() => {
    const tree: { [key: string]: Set<string> } = {};
    prompts.forEach(p => {
        if (p.category && !p.isDeleted) {
            if (!tree[p.category]) {
                tree[p.category] = new Set();
            }
            if (p.subCategory) {
                tree[p.category].add(p.subCategory);
            }
        }
    });

    const sortedCategories = [...categories].sort((a, b) => {
      if (a === 'Uncategorized') return 1;
      if (b === 'Uncategorized') return -1;
      return a.localeCompare(b);
    })

    return sortedCategories
      .filter(cat => cat in tree || !INITIAL_CATEGORIES.includes(cat))
      .map(catName => ({
        name: catName,
        subCategories: tree[catName] ? Array.from(tree[catName]).sort() : []
      }));
  }, [prompts, categories]);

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
    const newPrompt: Prompt = {
      id: `prompt-${Date.now()}`,
      title: 'Untitled Prompt',
      content: '',
      category: 'Uncategorized',
      subCategory: undefined,
      tags: [],
      isFavorite: false,
      isDeleted: false,
      isTemplate: false,
      userId: user?.uid,
      versions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPrompts(prev => [newPrompt, ...prev]);
    setActivePromptId(newPrompt.id);
    setView('All Prompts');
  }, [user, setView]);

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
            if (activeSubCategory) {
                filteredPrompts = filteredPrompts.filter(p => p.subCategory === activeSubCategory);
            }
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

    return filteredPrompts.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [prompts, view, activeSubCategory, filterTag, searchQuery]);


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
    setCategories,
    categoryTree,
    view,
    setView,
    activeSubCategory,
    setActiveSubCategory: _setView as (sub: string | null) => void,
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
