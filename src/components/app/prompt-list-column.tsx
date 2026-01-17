'use client';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PromptList } from './prompt-list';
import { usePrompts } from '@/contexts/prompt-context';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

export function PromptListColumn() {
  const { filterTag, setFilterTag, view, searchQuery, setSearchQuery } = usePrompts();
  return (
    <div className="flex h-full flex-col border-r bg-background">
      <div className="p-4 border-b space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">{view}</h2>
        <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search prompts..."
              className="w-full rounded-md pl-8 bg-card"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
        </div>
        {filterTag && (
          <div className="flex items-center justify-between">
            <Badge variant="secondary">
              Filtering by: {filterTag}
            </Badge>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setFilterTag(null)}>
              <X className="h-4 w-4" />
              <span className='sr-only'>Clear filter</span>
            </Button>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-auto">
        <PromptList />
      </div>
    </div>
  )
}
