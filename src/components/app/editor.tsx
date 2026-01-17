'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CardFooter } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Separator } from '@/components/ui/separator';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { getTagsForPrompt, refinePrompt } from '@/app/actions';
import { usePrompts } from '@/contexts/prompt-context';
import { useToast } from '@/hooks/use-toast';
import { Copy, History, Loader2, PenSquare, PlusCircle, Save, Sparkles, Trash, X } from 'lucide-react';
import { useEffect, useState, useTransition, useMemo } from 'react';


export function Editor() {
  const { activePromptId, getPromptById, updatePrompt, categories, view, categoryTree } = usePrompts();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [currentCategory, setCurrentCategory] = useState<string | undefined>(undefined);
  const [currentSubCategory, setCurrentSubCategory] = useState<string | undefined>(undefined);
  const [newSubCategoryName, setNewSubCategoryName] = useState('');


  const [isRefining, startRefining] = useTransition();
  const [isAutoTagging, startAutoTagging] = useTransition();
  const { toast } = useToast();

  const prompt = activePromptId ? getPromptById(activePromptId) : null;

  const subCategoryOptions = useMemo(() => {
    if (!currentCategory) return [];
    const treeNode = categoryTree.find(c => c.name === currentCategory);
    return treeNode ? treeNode.subCategories : [];
  }, [currentCategory, categoryTree]);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContent(prompt.content);
      setTags(prompt.tags);
      setCurrentCategory(prompt.category);
      setCurrentSubCategory(prompt.subCategory);
    } else {
      setTitle('');
      setContent('');
      setTags([]);
      setCurrentCategory(undefined);
      setCurrentSubCategory(undefined);
    }
  }, [prompt]);

  const handleSave = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, title, content, tags, category: currentCategory, subCategory: currentSubCategory });
      toast({
        title: 'Prompt Saved',
      });
    }
  };
  
  const handleCategoryChange = (newCategory: string) => {
    if (activePromptId) {
      setCurrentCategory(newCategory);
      // Reset sub-category if it's not valid for the new category
      const newSubOptions = categoryTree.find(c => c.name === newCategory)?.subCategories || [];
      if (!newSubOptions.includes(currentSubCategory || '')) {
          setCurrentSubCategory(undefined);
      }
      updatePrompt({ id: activePromptId, category: newCategory, subCategory: undefined });
    }
  };

  const handleSubCategoryChange = (newSubCategory: string) => {
    if (activePromptId) {
        setCurrentSubCategory(newSubCategory);
        updatePrompt({ id: activePromptId, subCategory: newSubCategory });
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (!tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput('');
    }
  };
  
  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleCopy = () => {
    if (typeof window !== 'undefined' && window.navigator.clipboard) {
        navigator.clipboard.writeText(content).then(() => {
            toast({
                title: 'Prompt Copied!',
                description: 'The prompt content has been copied to your clipboard.',
            });
        }).catch(err => {
            toast({
                title: 'Failed to Copy',
                description: 'Could not copy text to clipboard.',
                variant: 'destructive',
            });
        });
    }
  };

  const handleDelete = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, isDeleted: true });
      toast({
        title: 'Prompt Moved to Trash',
      });
    }
  };

  const handleSaveAsTemplate = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, isTemplate: !prompt?.isTemplate });
      toast({
        title: prompt?.isTemplate ? 'Removed from Templates' : 'Saved as Template',
        description: prompt?.isTemplate ? 'This prompt is no longer a template.' : 'This prompt can now be reused from the templates section.',
      });
    }
  };
  
  const handleRefine = () => {
    startRefining(async () => {
      try {
        const result = await refinePrompt({ promptContent: content });
        setContent(result.refinedContent);
        toast({
            title: 'Prompt Refined!',
            description: result.reasoning,
        });
      } catch (error) {
        toast({
          title: 'Error Refining Prompt',
          description: 'An unexpected error occurred.',
          variant: 'destructive',
        });
      }
    });
  };

  const handleAutoTag = () => {
    startAutoTagging(async () => {
        if (!content) {
            toast({
                title: 'Cannot generate tags',
                description: 'Prompt content is empty.',
                variant: 'destructive',
            });
            return;
        }
        try {
            const result = await getTagsForPrompt({ promptContent: content });
            if (result.tags && result.tags.length > 0) {
                const existingTagsLower = tags.map(t => t.toLowerCase());
                const newTags = [...new Set(result.tags.map(t => t.toLowerCase()))].filter(
                    t => !existingTagsLower.includes(t)
                );

                if (newTags.length > 0) {
                    setTags(prevTags => [...prevTags, ...newTags]);
                    toast({
                        title: 'Tags generated!',
                        description: `Added tags: ${newTags.join(', ')}`,
                    });
                } else {
                     toast({
                        title: 'No new tags generated.',
                        description: 'AI analysis did not suggest any tags you don\'t already have.'
                    });
                }
            } else {
                 toast({
                    title: 'No tags generated.',
                });
            }
        } catch (error) {
            console.error('Auto-tagging error:', error);
            toast({
                title: 'Error generating tags',
                description: 'An unexpected error occurred.',
                variant: 'destructive',
            });
        }
    });
};

  const handleCreateSubCategory = () => {
    if (newSubCategoryName.trim() && activePromptId && currentCategory) {
        const newSub = newSubCategoryName.trim();
        if (!subCategoryOptions.includes(newSub)) {
            setCurrentSubCategory(newSub);
            updatePrompt({ id: activePromptId, subCategory: newSub });
            toast({
              title: 'Sub-category created',
              description: `Successfully created and assigned "${newSub}".`
            })
        }
        setNewSubCategoryName('');
    }
  };


  if (!activePromptId || !prompt) {
    return (
      <div className="flex h-full items-center justify-center bg-card">
        <div className="text-center text-muted-foreground">
          <p>Select a prompt to start editing or create a new one.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-card">
        <div className="flex items-center justify-between p-4 border-b">
            <div>
                <Input 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleSave}
                    className="text-xl font-semibold border-0 shadow-none p-0 focus-visible:ring-0 h-auto"
                />
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 flex-wrap">
                    <Select value={currentCategory} onValueChange={handleCategoryChange}>
                        <SelectTrigger className="w-auto h-auto p-0 border-0 bg-transparent focus:ring-0 focus:ring-offset-0 gap-1">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {currentCategory && (
                        <>
                            <span>/</span>
                            <Select value={currentSubCategory} onValueChange={handleSubCategoryChange}>
                                <SelectTrigger className="w-auto h-auto p-0 border-0 bg-transparent focus:ring-0 focus:ring-offset-0 gap-1">
                                    <SelectValue placeholder="Select sub-category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {subCategoryOptions.map(sub => <SelectItem key={sub} value={sub}>{sub}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-5 w-5 -ml-1">
                                        <PlusCircle className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Create Sub-category</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Create a new sub-category under "{currentCategory}". This will also assign it to the current prompt.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <Input 
                                        placeholder="New sub-category name"
                                        value={newSubCategoryName}
                                        onChange={e => setNewSubCategoryName(e.target.value)} 
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                const actionButton = (e.target as HTMLElement).closest('[role="dialog"]')?.nextElementSibling?.querySelector('button:last-child') as HTMLElement | null;
                                                actionButton?.click();
                                            }
                                        }}
                                    />
                                    <AlertDialogFooter>
                                        <AlertDialogCancel onClick={() => setNewSubCategoryName('')}>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleCreateSubCategory}>Create & Assign</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                    <span>|</span>
                    <span>{content.length} chars</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" onClick={handleRefine} disabled={isRefining}>
                    {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    AI Refactor
                </Button>
                <Button variant="outline" onClick={handleSaveAsTemplate}>
                    {prompt.isTemplate ? 'Remove from Templates' : 'Save as Template'}
                </Button>
                <Separator orientation="vertical" className="h-6 mx-2" />
                <Button variant="ghost" size="icon" onClick={handleCopy}><Copy className="h-4 w-4"/></Button>
                {view !== 'Trash' && (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="hover:text-destructive">
                                <Trash className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will move the prompt to the trash. You can restore it later.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={handleDelete}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                    Delete
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
        </div>
        <Tabs defaultValue="editor" className="flex-1 flex flex-col">
            <div className="p-4 border-b">
                <TabsList>
                    <TabsTrigger value="editor"><PenSquare className="mr-2 h-4 w-4"/>Editor</TabsTrigger>
                    <TabsTrigger value="history"><History className="mr-2 h-4 w-4"/>History ({prompt.versions.length})</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="editor" className="flex-1 flex flex-col p-4 pt-0 mt-4">
                <Textarea
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your prompt here..."
                    className="flex-1 font-code text-base resize-none border-0 shadow-none focus-visible:ring-0"
                />
            </TabsContent>
            <TabsContent value="history" className="p-4">
                <p className="text-sm text-muted-foreground">Version history coming soon.</p>
            </TabsContent>
        </Tabs>
       <CardFooter className="border-t p-4 flex justify-between items-end">
            <div className="w-full max-w-md space-y-2">
                <div className="flex items-center justify-between">
                    <Label htmlFor="tags">Tags</Label>
                    <Button variant="ghost" size="sm" onClick={handleAutoTag} disabled={isAutoTagging}>
                        {isAutoTagging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                        Auto-tag
                    </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button onClick={() => removeTag(tag)}>
                        <X className="h-3 w-3" />
                    </button>
                    </Badge>
                ))}
                </div>
                <Input id="tags" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} placeholder="Add a tag..." />
            </div>
            <Button onClick={handleSave}><Save className="mr-2 h-4 w-4"/>Save</Button>
       </CardFooter>
    </div>
  );
}
