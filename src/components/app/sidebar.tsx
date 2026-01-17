'use client';
import {
  Star,
  Trash2,
  PlusCircle,
  LayoutGrid,
  Menu,
  ShoppingBasket,
  Code2,
  ImageIcon,
  PenSquare,
  LineChart,
  SlidersHorizontal,
  MoreHorizontal,
} from 'lucide-react';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Logo } from '@/components/icons';
import { UserNav } from './user-nav';
import { usePrompts } from '@/contexts/prompt-context';
import { Button } from '../ui/button';

export function AppSidebar() {
  const { createNewPrompt } = usePrompts();
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Logo className="size-7 text-sidebar-primary" />
          <span className="text-lg font-semibold">PromptMaster</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2 flex-col flex gap-4">
        <Button onClick={createNewPrompt} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
            <PlusCircle className="mr-2 h-4 w-4" />
            New Prompt
        </Button>
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="px-2 text-xs font-normal text-sidebar-foreground/70">WORKSPACE</SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                <SidebarMenuButton size="sm">
                    <Star />
                    Favorites
                </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="px-2 text-xs font-normal text-sidebar-foreground/70">TEMPLATES</SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                <SidebarMenuButton size="sm">
                    <LayoutGrid />
                    All Templates
                </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="flex justify-between items-center px-2 text-xs font-normal text-sidebar-foreground/70">
                <span>CATEGORIES</span>
                <button><PlusCircle className="h-4 w-4"/></button>
            </SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm" isActive>
                        <Menu />
                        All Prompts
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <ShoppingBasket />
                        Marketing
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <Code2 />
                        Code
                    </SidebarMenuButton>
                </SidebarMenuItem>
                 <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <ImageIcon />
                        Image Generation
                    </SidebarMenuButton>
                </SidebarMenuItem>
                 <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <PenSquare />
                        Writing
                    </SidebarMenuButton>
                </SidebarMenuItem>
                 <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <LineChart />
                        SEO
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <SlidersHorizontal />
                        Productivity
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm">
                        <MoreHorizontal />
                        Other
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
         <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton size="sm">
                    <Trash2 />
                    Trash
                </SidebarMenuButton>
            </SidebarMenuItem>
         </SidebarMenu>
        <SidebarSeparator />
        <UserNav />
      </SidebarFooter>
    </Sidebar>
  );
}
