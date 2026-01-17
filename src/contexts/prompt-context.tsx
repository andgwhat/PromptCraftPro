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
  addSubCategory: (categoryName: string, subCategoryName: string) => void;
  addImportedPrompts: (importedPrompts: Omit<Prompt, 'id' | 'createdAt' | 'updatedAt' | 'versions' | 'userId'>[]) => void;
}

const PromptContext = createContext<PromptContextType | undefined>(undefined);

const INITIAL_CATEGORIES = ["Marketing", "Code", "Image Generation", "Writing", "SEO", "Productivity", "Other"];


export function PromptProvider({ children }: { children: ReactNode }) {
  const { user, isUserLoading } = useUser();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [manualSubCategories, setManualSubCategories] = useState<Record<string, string[]>>({});
  const [view, _setView] = useState<string>('All Prompts');
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadedUserId, setLoadedUserId] = useState<string | null | undefined>(undefined);

  const setView = useCallback((newView: string) => {
    _setView(newView);
    setActiveSubCategory(null);
  }, []);

  // This effect handles loading data and resetting state ONLY when the user's authentication state changes.
  useEffect(() => {
    if (isUserLoading) {
      // Still waiting for Firebase to determine auth state.
      return;
    }

    if (user?.uid !== loadedUserId) {
      // User has changed (e.g., login, logout, or initial load).
      // Reset all state to ensure a clean slate for the new session.
      setFilterTag(null);
      setSearchQuery('');
      
      if (user) {
        // A user is now logged in.
        // Load the initial set of prompts for the user from mock data.
        const userPrompts = mockPrompts.map(p => ({...p, userId: user.uid, subCategory: p.subCategory || undefined}));
        
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const validPrompts = userPrompts.filter(p => {
          if (!p.isDeleted) return true;
          if (p.deletedAt) return new Date(p.deletedAt) > thirtyDaysAgo;
          return true;
        });
        
        setPrompts(validPrompts);
        setManualSubCategories({});
        
        const promptCategories = [...new Set(validPrompts.map(p => p.category).filter(Boolean) as string[])];
        setCategories([...new Set([...INITIAL_CATEGORIES, ...promptCategories, 'Uncategorized'])]);

        const firstPrompt = validPrompts.find(p => !p.isDeleted);
        if (firstPrompt) {
          setActivePromptId(firstPrompt.id);
          _setView(firstPrompt.category || 'All Prompts');
        } else {
          setActivePromptId(null);
          _setView('All Prompts');
        }
        
        setLoadedUserId(user.uid);
      } else {
        // No user is logged in (guest session or logout).
        // Start with a completely clean slate.
        setPrompts([]);
        setCategories(INITIAL_CATEGORIES);
        setManualSubCategories({});
        setActivePromptId(null);
        _setView('All Prompts');
        setLoadedUserId(null);
      }
    }
  }, [user, isUserLoading, loadedUserId]);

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

    for (const category in manualSubCategories) {
      if (!tree[category]) {
        tree[category] = new Set();
      }
      manualSubCategories[category].forEach(sub => tree[category].add(sub));
    }

    const sortedCategories = [...categories].sort((a, b) => {
      if (a === 'Uncategorized') return 1;
      if (b === 'Uncategorized') return -1;
      return a.localeCompare(b);
    });

    return sortedCategories
      .filter(cat => cat in tree || categories.includes(cat))
      .map(catName => ({
        name: catName,
        subCategories: tree[catName] ? Array.from(tree[catName]).sort() : []
      }));
  }, [prompts, categories, manualSubCategories]);

  const addCategory = useCallback((newCategory: string) => {
    if (newCategory && !categories.includes(newCategory)) {
        setCategories(prev => [...prev, newCategory]);
    }
  }, [categories]);

  const addSubCategory = useCallback((categoryName: string, subCategoryName: string) => {
    setManualSubCategories(prev => {
        const currentSubs = prev[categoryName] || [];
        if (currentSubs.includes(subCategoryName)) {
            return prev; // Avoid duplicates
        }
        return {
            ...prev,
            [categoryName]: [...currentSubs, subCategoryName],
        };
    });
  }, []);

  const addImportedPrompts = useCallback((importedPrompts: Omit<Prompt, 'id' | 'createdAt' | 'updatedAt' | 'versions' | 'userId'>[]) => {
    const newPrompts = importedPrompts.map((p, index): Prompt => ({
      ...p,
      id: `prompt-${Date.now()}-${Math.random()}`,
      userId: user?.uid,
      versions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  
    setPrompts(prevPrompts => [...newPrompts, ...prevPrompts]);
  
    const newCategoriesFromImport = [...new Set(newPrompts.map(p => p.category).filter(Boolean) as string[])];
    
    setCategories(prev => [...new Set([...prev, ...newCategoriesFromImport])]);
    
    setManualSubCategories(prev => {
      const newSubs = { ...prev };
      newPrompts.forEach(p => {
        if (p.category && p.subCategory) {
          if (!newSubs[p.category]) {
            newSubs[p.category] = [];
          }
          if (!newSubs[p.category].includes(p.subCategory)) {
            newSubs[p.category].push(p.subCategory);
          }
        }
      });
      return newSubs;
    });
  
  }, [user]);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

  const updatePrompt = useCallback((updatedPromptData: Partial<Prompt> & { id: string }) => {
    setPrompts(prevPrompts => {
        const newPrompts = prevPrompts.map(p => {
            if (p.id === updatedPromptData.id) {
                const updatedFields: Partial<Prompt> = { ...updatedPromptData };

                // Set/unset deletedAt when deletion status changes
                if (updatedPromptData.isDeleted === true && !p.isDeleted) {
                    updatedFields.deletedAt = new Date().toISOString();
                } else if (updatedPromptData.isDeleted === false && p.isDeleted) {
                    updatedFields.deletedAt = undefined;
                }

                return { 
                    ...p, 
                    ...updatedFields, 
                    updatedAt: new Date().toISOString() 
                };
            }
            return p;
        });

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
      category: view !== 'All Prompts' && view !== 'Favorites' && view !== 'Templates' && view !== 'Trash' ? view : 'Uncategorized',
      subCategory: activeSubCategory || undefined,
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
  }, [user, view, activeSubCategory]);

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
    setActiveSubCategory,
    searchQuery,
    setSearchQuery,
    addSubCategory,
    addImportedPrompts,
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
