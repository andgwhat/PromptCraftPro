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
import { Star, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';

export function PromptList() {
  const { prompts, activePromptId, setActivePromptId, updatePrompt } = usePrompts();
  const nonDeletedPrompts = prompts.filter(p => !p.isDeleted);

  return (
    <div className="p-2 space-y-2">
        {nonDeletedPrompts.map((prompt) => (
            <Card 
                key={prompt.id} 
                className={cn(
                    'cursor-pointer hover:border-ring/50',
                    activePromptId === prompt.id ? 'border-ring' : ''
                )}
                onClick={() => setActivePromptId(prompt.id)}
            >
                <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold truncate">{prompt.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground line-clamp-2 pb-2">
                    <p>{prompt.content}</p>
                </CardContent>
                <CardFooter className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        {prompt.category && <Badge variant="outline" className="font-normal">{prompt.category.toUpperCase()}</Badge>}
                        <span>{formatDistanceToNow(new Date(prompt.updatedAt), { addSuffix: true })}</span>
                    </div>
                    <div className="flex items-center gap-1">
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
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 hover:text-destructive"
                            onClick={(e) => {
                                e.stopPropagation();
                                updatePrompt({ id: prompt.id, isDeleted: true });
                            }}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </CardFooter>
            </Card>
        ))}
    </div>
  );
}
