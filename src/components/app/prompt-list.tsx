'use client';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { usePrompts } from '@/contexts/prompt-context';

export function PromptList() {
  const { prompts, activePromptId, setActivePromptId } = usePrompts();
  const nonDeletedPrompts = prompts.filter(p => !p.isDeleted);

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Your Prompts</SidebarGroupLabel>
      <SidebarMenu>
        {nonDeletedPrompts.map((prompt) => (
          <SidebarMenuItem key={prompt.id}>
            <SidebarMenuButton
              size="sm"
              isActive={prompt.id === activePromptId}
              onClick={() => setActivePromptId(prompt.id)}
            >
              <span className="truncate">{prompt.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
