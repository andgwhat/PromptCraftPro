'use client';

import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, X, Copy, History, PenSquare, Save } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { usePrompts } from '@/contexts/prompt-context';
import { refinePrompt } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function Editor() {
  const { activePromptId, getPromptById, updatePrompt, categories } = usePrompts();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [isRefining, startRefining] = useTransition();
  const { toast } = useToast();

  const prompt = activePromptId ? getPromptById(activePromptId) : null;

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContent(prompt.content);
      setTags(prompt.tags);
    } else {
      setTitle('');
      setContent('');
      setTags([]);
    }
  }, [prompt]);

  const handleSave = () => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, title, content, tags });
      toast({
        title: 'Prompt Saved',
      });
    }
  };
  
  const handleCategoryChange = (newCategory: string) => {
    if (activePromptId) {
      updatePrompt({ id: activePromptId, category: newCategory });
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
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <Select value={prompt.category} onValueChange={handleCategoryChange}>
                        <SelectTrigger className="w-auto h-auto p-0 border-0 bg-transparent focus:ring-0 focus:ring-offset-0 gap-1">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <span>|</span>
                    <span>{content.length} chars</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" onClick={handleRefine} disabled={isRefining}>
                    {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    AI Refactor
                </Button>
                <Button variant="outline">Save as Template</Button>
                <Separator orientation="vertical" className="h-6 mx-2" />
                <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(content)}><Copy className="h-4 w-4"/></Button>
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
       <div className="border-t p-4 flex justify-between items-end">
            <div className="w-full max-w-md space-y-2">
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
                <Input id="tags" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} placeholder="Add a tag..." />
            </div>
            <Button onClick={handleSave}><Save className="mr-2 h-4 w-4"/>Save</Button>
       </div>
    </div>
  );
}
