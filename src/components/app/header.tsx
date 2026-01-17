'use client';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { usePrompts } from '@/contexts/prompt-context';
import { ArrowLeft, LayoutGrid, Star } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';

export function Header() {
    const { activePromptId, getPromptById, updatePrompt, setActivePromptId } = usePrompts();
    const prompt = activePromptId ? getPromptById(activePromptId) : null;

    const handleFavoriteToggle = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (prompt) {
            updatePrompt({ id: prompt.id, isFavorite: !prompt.isFavorite });
        }
    }

    const handleTemplateToggle = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (prompt) {
            updatePrompt({ id: prompt.id, isTemplate: !prompt.isTemplate });
        }
    };

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
      <SidebarTrigger className="md:hidden" />
      {/* Back button for mobile */}
      {activePromptId && (
        <Button variant="ghost" size="icon" className="md:hidden h-8 w-8" onClick={() => setActivePromptId(null)}>
            <ArrowLeft className="h-4 w-4" />
        </Button>
      )}
      <Breadcrumb className="hidden md:flex">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#">Prompts</BreadcrumbLink>
          </BreadcrumbItem>
          {prompt && (
            <>
              {prompt.category && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink href="#">{prompt.category}</BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
               {prompt.subCategory && (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink href="#">{prompt.subCategory}</BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="max-w-40 truncate">{prompt.title}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        {prompt && (
            <>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleTemplateToggle}>
                    <LayoutGrid className={cn('h-4 w-4', prompt.isTemplate ? 'text-primary' : 'text-muted-foreground/50')} />
                    <span className="sr-only">Toggle Template</span>
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleFavoriteToggle}>
                    <Star className={cn('h-4 w-4 text-muted-foreground/50', prompt.isFavorite && 'fill-yellow-400 text-yellow-400')}/>
                    <span className="sr-only">Favorite</span>
                </Button>
            </>
        )}
      </div>
    </header>
  );
}
