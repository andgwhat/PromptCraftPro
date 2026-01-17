'use client';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
  } from '@/components/ui/card';
import { usePrompts } from '@/contexts/prompt-context';
import { Badge } from '../ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { LayoutGrid, Star, Undo2 } from 'lucide-react';
import { Button } from '../ui/button';

export function PromptList() {
  const { displayedPrompts, activePromptId, setActivePromptId, updatePrompt, setFilterTag, view } = usePrompts();

  if (displayedPrompts === null) {
    return <div className="p-4 text-center text-sm text-muted-foreground">Loading prompts...</div>;
  }

  if (displayedPrompts.length === 0) {
    return <div className="p-4 text-center text-sm text-muted-foreground">No prompts found.</div>;
  }

  return (
    <div className="p-2 space-y-2">
        {displayedPrompts.map((prompt) => (
            <Card 
                key={prompt.id} 
                className={cn(
                    'cursor-pointer hover:border-ring/50',
                    activePromptId === prompt.id ? 'border-ring' : ''
                )}
                onClick={() => setActivePromptId(prompt.id)}
            >
                <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold truncate flex items-center justify-between">
                      <span className="truncate pr-2">{prompt.title}</span>
                       {view !== 'Trash' ? (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    updatePrompt({ id: prompt.id, isTemplate: !prompt.isTemplate });
                                }}
                                title={prompt.isTemplate ? "Remove from templates" : "Save as template"}
                            >
                                <LayoutGrid className={cn('h-4 w-4', prompt.isTemplate ? 'text-primary' : 'text-muted-foreground/50')} />
                            </Button>
                        ) : (
                            prompt.isTemplate && <LayoutGrid className="h-4 w-4 text-primary shrink-0" title="Template" />
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground line-clamp-2 pb-2">
                    <p>{prompt.content}</p>
                </CardContent>
                <CardFooter className="flex-col items-start gap-2 text-xs text-muted-foreground pt-2">
                    <div className='flex justify-between items-center w-full'>
                        <div className="flex items-center gap-2 flex-wrap">
                            {prompt.category && <Badge variant="outline" className="font-normal">{prompt.category.toUpperCase()}</Badge>}
                            {prompt.subCategory && <Badge variant="secondary" className="font-normal">{prompt.subCategory}</Badge>}
                            <span>{formatDistanceToNow(new Date(prompt.updatedAt), { addSuffix: true })}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            {view !== 'Trash' && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updatePrompt({ id: prompt.id, isFavorite: !prompt.isFavorite });
                                    }}
                                >
                                    <Star className={cn('h-4 w-4', prompt.isFavorite ? 'fill-yellow-400 text-yellow-500' : '')} />
                                </Button>
                            )}
                             {view === 'Trash' && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    title="Restore prompt"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updatePrompt({ id: prompt.id, isDeleted: false });
                                    }}
                                >
                                    <Undo2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                    {prompt.tags && prompt.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {prompt.tags.map(tag => (
                                <Badge 
                                    key={tag} 
                                    variant="secondary" 
                                    className="cursor-pointer hover:bg-primary/20"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setFilterTag(tag);
                                    }}
                                >
                                    {tag}
                                </Badge>
                            ))}
                        </div>
                    )}
                </CardFooter>
            </Card>
        ))}
    </div>
  );
}
