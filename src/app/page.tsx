'use client';

import { Editor } from '@/components/app/editor';
import { PromptListColumn } from '@/components/app/prompt-list-column';
import { MainLayout } from '@/components/app/main-layout';
import { usePrompts } from '@/contexts/prompt-context';
import { cn } from '@/lib/utils';

export default function Home() {
  const { activePromptId } = usePrompts();

  return (
    <MainLayout>
        <div className="grid h-full grid-cols-1 md:grid-cols-[minmax(300px,400px)_1fr]">
            {/* On mobile, hide list when a prompt is active. On desktop, always show. */}
            <div className={cn(
              "h-full flex-col",
              activePromptId ? 'hidden md:flex' : 'flex'
            )}>
              <PromptListColumn />
            </div>

            {/* On mobile, only show editor when a prompt is active. On desktop, always show it. */}
            <div className={cn(
              'h-full flex-col',
              activePromptId ? 'flex' : 'hidden md:flex'
            )}>
              <Editor />
            </div>
        </div>
    </MainLayout>
  );
}
