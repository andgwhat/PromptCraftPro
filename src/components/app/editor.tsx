'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Tags, X, Star, Trash2 } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { usePrompts } from '@/contexts/prompt-context';
import { getTagsForPrompt, refinePrompt } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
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
  } from '@/components/ui/alert-dialog';

export function Editor() {
  const { activePromptId, getPromptById, updatePrompt, setActivePromptId } = usePrompts();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  const [isRefining, startRefining] = useTransition();
  const [isTagging, startTagging] = useTransition();
  const { toast } = useToast();

  useEffect(() => {
    if (activePromptId) {
      const prompt = getPromptById(activePromptId);
      if (prompt) {
        setTitle(prompt.title);
        setContent(prompt.content);
        setTags(prompt.tags);
        setIsFavorite(prompt.isFavorite);
      }
    }
  }, [activePromptId, getPromptById]);

  const handleSave = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, title, content, tags, isFavorite });
      toast({
        title: 'Prompt Saved',
        description: `"${title}" has been updated.`,
      });
    }
  };
  
  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput('');
    }
  };
  
  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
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
    startTagging(async () => {
        try {
            const result = await getTagsForPrompt({ promptContent: content });
            const newTags = result.tags.filter(tag => !tags.includes(tag));
            setTags([...tags, ...newTags]);
            toast({
                title: 'Tags Generated',
                description: `${newTags.length} new tags have been added.`,
            });
        } catch (error) {
            toast({
              title: 'Error Generating Tags',
              description: 'An unexpected error occurred.',
              variant: 'destructive',
            });
        }
    });
  };

  const handleDelete = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, isDeleted: true });
      toast({
        title: 'Prompt Deleted',
        description: `"${title}" has been moved to the trash.`,
      });
      setActivePromptId(null);
    }
  };

  if (!activePromptId) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">Welcome to PromptCraft Pro</h2>
          <p className="text-muted-foreground">Select a prompt to start editing or create a new one.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 gap-8 lg:grid-cols-3">
        <Card className="col-span-1 lg:col-span-2">
            <CardHeader>
                <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="border-none px-0 text-2xl font-bold shadow-none focus-visible:ring-0"
                    placeholder="Prompt Title"
                />
            </CardHeader>
            <CardContent>
                <div className="grid gap-4">
                    <div>
                        <Label htmlFor="content" className="sr-only">Content</Label>
                        <Textarea
                            id="content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Write your prompt here..."
                            className="min-h-[400px] font-code text-base"
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
        <div className="col-span-1">
            <Card>
                <CardHeader>
                    <CardTitle>Details</CardTitle>
                    <CardDescription>Manage your prompt's metadata and versions.</CardDescription>
                </CardHeader>
                <CardContent>
                   <Tabs defaultValue="details">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="details">Details</TabsTrigger>
                            <TabsTrigger value="versions">Versions</TabsTrigger>
                        </TabsList>
                        <TabsContent value="details" className="mt-4 space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="tags">Tags</Label>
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
                                <Input id="tags" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} placeholder="Add a tag and press Enter" />
                            </div>
                             <div className="space-y-4">
                                <Button variant="outline" className="w-full" onClick={handleRefine} disabled={isRefining}>
                                    {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                                    Refine with AI
                                </Button>
                                <Button variant="outline" className="w-full" onClick={handleAutoTag} disabled={isTagging}>
                                    {isTagging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Tags className="mr-2 h-4 w-4" />}
                                    Auto-tag
                                </Button>
                            </div>
                        </TabsContent>
                        <TabsContent value="versions" className="mt-4">
                            <p className="text-sm text-muted-foreground">Version history coming soon.</p>
                        </TabsContent>
                    </Tabs>
                </CardContent>
                <CardFooter className="flex justify-between border-t px-6 py-4">
                    <div className="flex items-center gap-1">
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                                    <Trash2 className="h-5 w-5" />
                                    <span className="sr-only">Delete</span>
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will move the prompt &quot;{title}&quot; to the trash. You can restore it later.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className={buttonVariants({ variant: "destructive" })}>
                                    Delete
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                        <Button variant="ghost" size="icon" onClick={() => setIsFavorite(!isFavorite)}>
                            <Star className={`h-5 w-5 ${isFavorite ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`}/>
                            <span className="sr-only">Favorite</span>
                        </Button>
                    </div>
                    <Button onClick={handleSave}>Save</Button>
                </CardFooter>
            </Card>
        </div>
    </div>
  );
}
