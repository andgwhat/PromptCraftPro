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
  setCategories: (value: React.SetStateAction<string[]>) => void;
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
const CATEGORY_ORDER_STORAGE_KEY = 'prompt-craft-pro-category-order';


export function PromptProvider({ children }: { children: ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, _setActivePromptId] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [categories, setCategoriesState] = useState<string[]>([]);
  const [manualSubCategories, setManualSubCategories] = useState<Record<string, string[]>>({});
  const [view, _setView] = useState<string>('All Prompts');
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const isMobile = useIsMobile();
  const { setOpenMobile } = useSidebar();
  const [sessionUser, setSessionUser] = useState<typeof user | null>(null);

  const setActivePromptId = useCallback((id: string | null) => {
    _setActivePromptId(id);
  }, []);

  const setView = useCallback((newView: string) => {
    _setView(newView);
    setActiveSubCategory(null);
    if (isMobile) {
      setActivePromptId(null);
      setOpenMobile(false);
    }
  }, [isMobile, setActivePromptId, setOpenMobile]);
  
  const promptsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'prompts');
  }, [user, firestore]);

  const { data: firestorePrompts, isLoading: promptsLoading } = useCollection<Prompt>(promptsQuery);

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
  
  useEffect(() => {
    if (!promptsLoading && !isMobile) {
      if (activePromptId && !displayedPrompts?.some(p => p.id === activePromptId)) {
        setActivePromptId(displayedPrompts?.[0]?.id || null);
      } else if (!activePromptId && (displayedPrompts?.length ?? 0) > 0) {
        setActivePromptId(displayedPrompts?.[0]?.id || null);
      }
    }
  }, [displayedPrompts, activePromptId, promptsLoading, isMobile, setActivePromptId]);

  const getPromptById = useCallback((id: string) => prompts.find(p => p.id === id), [prompts]);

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
    
    if ('subCategory' in dataToUpdate && dataToUpdate.subCategory === undefined) {
        updatedFields.subCategory = deleteField();
    }

    await updateDoc(docRef, updatedFields);
  }, [user, firestore]);

  const setCategories = useCallback((newOrder: React.SetStateAction<string[]>) => {
    setCategoriesState(prev => {
        const updatedOrder = typeof newOrder === 'function' ? newOrder(prev) : newOrder;
        if (user) {
            try {
                localStorage.setItem(`${CATEGORY_ORDER_STORAGE_KEY}-${user.uid}`, JSON.stringify(updatedOrder));
            } catch(e) {
                console.error("Failed to save category order:", e);
            }
        }
        return updatedOrder;
    });
  }, [user]);

  useEffect(() => {
    if (isUserLoading) return;
    
    if (sessionUser?.uid !== user?.uid) {
        setSessionUser(user);
        setPrompts([]);
        _setActivePromptId(null);
        setFilterTag(null);
        setSearchQuery('');
        _setView('All Prompts'); // Use _setView to avoid side effects
        setActiveSubCategory(null);
        setManualSubCategories({});

        if (user && firestore) {
            const promptsRef = collection(firestore, "users", user.uid, "prompts");
            getDocs(query(promptsRef, limit(1))).then(snapshot => {
                if (snapshot.empty) {
                    const batch = writeBatch(firestore);
                    mockPrompts.forEach(p => {
                        const { id, ...promptData } = p;
                        const docRef = doc(promptsRef);
                        const newPrompt: Omit<Prompt, 'id' | 'createdAt' | 'updatedAt' | 'versions'> & { id: string, createdAt: string, updatedAt: string, versions: [] } = {
                            ...promptData,
                            id: docRef.id,
                            userId: user.uid,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                            versions: [],
                        };
                        if (!newPrompt.subCategory) {
                          delete (newPrompt as any).subCategory;
                        }
                        batch.set(docRef, newPrompt);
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
            const allCategoriesSet = new Set([...INITIAL_CATEGORIES, ...promptCategories, 'Uncategorized']);
            
            let savedOrder: string[] = [];
            try {
                const savedOrderJSON = localStorage.getItem(`${CATEGORY_ORDER_STORAGE_KEY}-${user.uid}`);
                if (savedOrderJSON) {
                    savedOrder = JSON.parse(savedOrderJSON);
                }
            } catch (e) {
                console.error("Failed to load category order:", e);
            }

            // Use the saved order as the base, but only for categories that still exist
            const finalOrder = [...savedOrder.filter(cat => allCategoriesSet.has(cat))];
            
            // Find any new categories that aren't in our saved order yet
            const newCategories = Array.from(allCategoriesSet).filter(cat => !finalOrder.includes(cat));
            newCategories.sort((a,b) => a.localeCompare(b)); // Sort new categories alphabetically

            // Add the new sorted categories to the end, before Uncategorized
            const uncategorizedIndex = finalOrder.indexOf('Uncategorized');
            if (uncategorizedIndex > -1) {
              finalOrder.splice(uncategorizedIndex, 0, ...newCategories);
            } else {
              finalOrder.push(...newCategories);
            }
            
            // Ensure "Uncategorized" is always last if it exists
            const hasUncategorized = allCategoriesSet.has('Uncategorized');
            const currentUncategorizedIndex = finalOrder.indexOf('Uncategorized');

            if (hasUncategorized && (currentUncategorizedIndex === -1 || currentUncategorizedIndex !== finalOrder.length -1)) {
              if (currentUncategorizedIndex > -1) {
                finalOrder.splice(currentUncategorizedIndex, 1);
              }
              finalOrder.push('Uncategorized');
            } else if (!hasUncategorized && currentUncategorizedIndex > -1) {
               finalOrder.splice(currentUncategorizedIndex, 1);
            }


            setCategoriesState(finalOrder);
        }
    } else {
        setPrompts([]);
        setCategoriesState(INITIAL_CATEGORIES);
    }
  }, [user, isUserLoading, firestore, sessionUser, firestorePrompts]);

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
    
    return categories
      .map(catName => ({
        name: catName,
        subCategories: tree[catName] ? Array.from(tree[catName]).sort() : []
      }))
      .filter(node => node.name in tree || INITIAL_CATEGORIES.includes(node.name) || node.name in manualSubCategories);
  }, [prompts, categories, manualSubCategories]);

  const addCategory = useCallback((newCategory: string) => {
    if (newCategory && !categories.includes(newCategory)) {
        setCategories(prev => {
            const copy = [...prev];
            const uncategorizedIndex = copy.indexOf('Uncategorized');
            if (uncategorizedIndex !== -1) {
                copy.splice(uncategorizedIndex, 0, newCategory);
                return copy;
            }
            return [...copy, newCategory];
        });
    }
  }, [categories, setCategories]);

  const addSubCategory = useCallback((categoryName: string, subCategoryName: string) => {
    setManualSubCategories(prev => {
        const currentSubs = prev[categoryName] || [];
        if (currentSubs.includes(subCategoryName)) {
            return prev;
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
      const newPrompt: Omit<Prompt, 'id'> & { id: string } = {
        ...(p as any),
        id: docRef.id,
        userId: user.uid,
        versions: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
       if (!newPrompt.subCategory) {
          delete (newPrompt as any).subCategory;
      }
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
  }, [user, firestore, view, activeSubCategory, setActivePromptId]);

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
