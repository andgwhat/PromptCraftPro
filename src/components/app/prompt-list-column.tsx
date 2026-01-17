'use client';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PromptList } from './prompt-list';

export function PromptListColumn() {
  return (
    <div className="flex h-full flex-col border-r bg-background">
      <div className="p-4 border-b">
        <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search prompts..."
              className="w-full rounded-md pl-8 bg-card"
            />
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <PromptList />
      </div>
    </div>
  )
}
