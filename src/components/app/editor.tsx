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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Copy, History, Loader2, PenSquare, Save, Sparkles, Trash, X, PlusCircle } from 'lucide-react';
import { useEffect, useState, useTransition, useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';
import type { PromptVersion } from '@/lib/types';


export function Editor() {
  const { activePromptId, getPromptById, updatePrompt, categories, view, categoryTree, addSubCategory } = usePrompts();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [currentCategory, setCurrentCategory] = useState<string | undefined>(undefined);
  const [currentSubCategory, setCurrentSubCategory] = useState<string | undefined>(undefined);
  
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
      // When category changes, always reset the sub-category.
      setCurrentSubCategory(undefined);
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

  const handleRefine = () => {
    startRefining(async () => {
      if (!prompt) return;
      try {
        const result = await refinePrompt({ promptContent: content });
        
        const newVersion: PromptVersion = {
          id: `v-${Date.now()}`,
          content: result.refinedContent,
          note: `AI Refined: ${result.reasoning}`,
          timestamp: new Date().toISOString(),
        };

        const updatedVersions = [newVersion, ...prompt.versions];

        updatePrompt({
          id: prompt.id,
          versions: updatedVersions,
        });

        toast({
          title: 'New Version Created!',
          description: 'AI-refined version has been saved. Check the History tab to view and restore it.',
        });
      } catch (error) {
        console.error("Refining error:", error);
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

  if (!activePromptId || !prompt) {
    return (
      <div className="flex h-full items-center justify-center bg-card">
        <div className="text-center text-muted-foreground hidden md:block">
          <p>Select a prompt to start editing or create a new one.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-card">
        <div className="flex items-center justify-between gap-4 p-4 border-b">
            <div className="flex-1 min-w-0">
                <Input 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleSave}
                    className="text-xl font-semibold border-0 shadow-none p-0 focus-visible:ring-0 h-auto w-full"
                />
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-muted-foreground mt-1">
                    <Select value={currentCategory} onValueChange={handleCategoryChange}>
                        <SelectTrigger className="w-auto h-auto p-0 border-0 bg-transparent hover:text-foreground focus:ring-0 focus:ring-offset-0 gap-1 transition-colors">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        </SelectContent>
                    </Select>

                    {(currentCategory && subCategoryOptions.length > 0) && (
                        <>
                            <span className="text-muted-foreground/50">/</span>
                            <Select value={currentSubCategory} onValueChange={handleSubCategoryChange}>
                                <SelectTrigger className="w-auto h-auto p-0 border-0 bg-transparent hover:text-foreground focus:ring-0 focus:ring-offset-0 gap-1 transition-colors">
                                    <SelectValue placeholder="Select sub-category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {subCategoryOptions.map(sub => <SelectItem key={sub} value={sub}>{sub}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </>
                    )}

                    <span className="text-muted-foreground/50 mx-1">•</span>
                    <span>{content.length} chars</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleRefine} disabled={isRefining}>
                    {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Refine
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
            <TabsContent value="history" className="flex-1 overflow-y-auto p-4 space-y-4">
                {prompt.versions && prompt.versions.length > 0 ? (
                prompt.versions.map((version) => (
                    <Card key={version.id}>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold">
                        Version from {formatDistanceToNow(new Date(version.timestamp), { addSuffix: true })}
                        </CardTitle>
                        {version.note && <CardDescription className="pt-1 text-xs">{version.note}</CardDescription>}
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground whitespace-pre-wrap font-code border-t border-b py-4 my-2">
                        {version.content}
                    </CardContent>
                    <CardFooter>
                        <Button variant="outline" size="sm" onClick={() => {
                        setContent(version.content);
                        toast({ title: 'Version Restored to Editor', description: 'The content in the editor has been updated. Save the prompt to keep this version.' });
                        }}>
                        Restore to Editor
                        </Button>
                    </CardFooter>
                    </Card>
                ))
                ) : (
                <p className="text-sm text-muted-foreground">No version history for this prompt.</p>
                )}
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
