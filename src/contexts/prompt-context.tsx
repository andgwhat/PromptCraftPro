'use client';

import type { Prompt } from '@/lib/types';
import { mockPrompts } from '@/lib/data';
import { createContext, useCallback, useContext, useState, type ReactNode, useEffect, useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, setDoc, getDocs, query, limit, updateDoc, deleteField } from 'firebase/firestore';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebar } from '@/components/ui/sidebar';

interface CategoryNode {
  name: string;
  subCategories: string[];
}

interface PromptContextType {
  prompts: Prompt[];
  displayedPrompts: Prompt[] | null;
  promptsLoading: boolean;
  activePromptId: string | null;
  setActivePromptId: (id: string | null) => void;
  getPromptById: (id: string) => Prompt | undefined;
  updatePrompt: (updatedPromptData: Partial<Prompt> & { id: string }) => void;
  createNewPrompt: () => Promise<void>;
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
  const firestore = useFirestore();

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [manualSubCategories, setManualSubCategories] = useState<Record<string, string[]>>({});
  const [view, _setView] = useState<string>('All Prompts');
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const isMobile = useIsMobile();
  const { setOpenMobile } = useSidebar();
  const [sessionUser, setSessionUser] = useState<typeof user | null>(null);

  const setView = useCallback((newView: string) => {
    _setView(newView);
    setActiveSubCategory(null);
    if (isMobile) {
      setActivePromptId(null);
    }
  }, [isMobile]);
  
  const promptsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'prompts');
  }, [user, firestore]);

  const { data: firestorePrompts, isLoading: promptsLoading } = useCollection<Prompt>(promptsQuery);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

  const displayedPrompts = useMemo(() => {
    if (user && promptsLoading) return null;
    
    let filteredPrompts = prompts;

    if (!user) {
        return [];
    }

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
  }, [prompts, view, activeSubCategory, filterTag, searchQuery, promptsLoading, user]);

  const updatePrompt = useCallback(async (updatedPromptData: Partial<Prompt> & { id: string }) => {
    if (!user || !firestore) return;
    const { id, ...dataToUpdate } = updatedPromptData;
    const docRef = doc(firestore, 'users', user.uid, 'prompts', id);

    const updatedFields: Record<string, any> = {
        ...dataToUpdate,
        updatedAt: new Date().toISOString(),
    };

    if (updatedPromptData.isDeleted === true) {
      updatedFields.deletedAt = new Date().toISOString();
    } else if (updatedPromptData.isDeleted === false) {
      updatedFields.deletedAt = deleteField();
    }
    
    // Firestore does not support `undefined`. If subCategory is being unset,
    // we must explicitly delete the field.
    if ('subCategory' in dataToUpdate && dataToUpdate.subCategory === undefined) {
        updatedFields.subCategory = deleteField();
    }

    await updateDoc(docRef, updatedFields);
  }, [user, firestore]);
  
  useEffect(() => {
    if (isUserLoading) return;
    
    if (sessionUser?.uid !== user?.uid) {
        setSessionUser(user);
        setPrompts([]);
        setActivePromptId(null);
        setFilterTag(null);
        setSearchQuery('');
        setView('All Prompts');
        setManualSubCategories({});

        if (user && firestore) {
            // Data is now handled by useCollection, but we need to seed initial data.
            const promptsRef = collection(firestore, "users", user.uid, "prompts");
            getDocs(query(promptsRef, limit(1))).then(snapshot => {
                if (snapshot.empty) {
                    const batch = writeBatch(firestore);
                    mockPrompts.forEach(p => {
                        const { id, ...promptData } = p;
                        const docRef = doc(promptsRef);
                        batch.set(docRef, {
                            ...promptData,
                            id: docRef.id,
                            userId: user.uid,
                        });
                    });
                    batch.commit();
                }
            });
        }
    }

    if (user) {
        if (firestorePrompts) {
            setPrompts(firestorePrompts);
            const promptCategories = [...new Set(firestorePrompts.map(p => p.category).filter(Boolean) as string[])];
            setCategories([...new Set([...INITIAL_CATEGORIES, ...promptCategories, 'Uncategorized'])]);
        }
    } else {
        // Guest user
        setPrompts([]);
        setCategories(INITIAL_CATEGORIES);
    }
  }, [user, isUserLoading, firestore, sessionUser, firestorePrompts, setView]);
  
  useEffect(() => {
    if (!promptsLoading && !isMobile) {
      const activePromptExistsAndVisible = displayedPrompts?.some(p => p.id === activePromptId);
      if (!activePromptExistsAndVisible) {
        setActivePromptId(displayedPrompts?.[0]?.id || null);
      }
    }

    // Handle prompt deletion selection
    if (activePromptId && !prompts.some(p => p.id === activePromptId)) {
        const nextPrompt = displayedPrompts?.find(p => p.id !== activePromptId);
        setActivePromptId(nextPrompt?.id || null);
    }
  }, [displayedPrompts, activePromptId, promptsLoading, isMobile, prompts]);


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

  const addImportedPrompts = useCallback(async (importedPrompts: Omit<Prompt, 'id' | 'createdAt' | 'updatedAt' | 'versions' | 'userId'>[]) => {
    if (!user || !firestore) return;
    
    const batch = writeBatch(firestore);
    const promptsRef = collection(firestore, 'users', user.uid, 'prompts');

    importedPrompts.forEach(p => {
      const docRef = doc(promptsRef);
      const newPrompt: Prompt = {
        ...(p as any),
        id: docRef.id,
        userId: user.uid,
        versions: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      batch.set(docRef, newPrompt);
    });
    
    await batch.commit();
  
  }, [user, firestore]);

  const createNewPrompt = useCallback(async (): Promise<void> => {
    if (!user || !firestore) {
      return;
    }
    
    const newPromptRef = doc(collection(firestore, 'users', user.uid, 'prompts'));
    
    const newPromptData: Record<string, any> = {
      id: newPromptRef.id,
      title: 'Untitled Prompt',
      content: '',
      category: view !== 'All Prompts' && view !== 'Favorites' && view !== 'Templates' && view !== 'Trash' && view !== 'Uncategorized' ? view : 'Uncategorized',
      tags: [],
      isFavorite: false,
      isDeleted: false,
      isTemplate: false,
      userId: user.uid,
      versions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (activeSubCategory) {
      newPromptData.subCategory = activeSubCategory;
    }

    await setDoc(newPromptRef, newPromptData);
    setActivePromptId(newPromptData.id);
    if(isMobile) setOpenMobile(false);
  }, [user, firestore, view, activeSubCategory, isMobile, setOpenMobile]);

  const value: PromptContextType = {
    prompts,
    displayedPrompts,
    promptsLoading,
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
