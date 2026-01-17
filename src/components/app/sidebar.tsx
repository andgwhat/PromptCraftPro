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
  Download,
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
} from "@/components/ui/alert-dialog";
import { Input } from "../ui/input";
import { useState, useEffect } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';

function SortableMenuItem({ id, children }: { id: string; children: React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 10 : 'auto',
  };

  return (
    <SidebarMenuItem ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </SidebarMenuItem>
  );
}


export function AppSidebar() {
  const { createNewPrompt, setView, view, categories, addCategory, setCategories, displayedPrompts } = usePrompts();
  const [newCategory, setNewCategory] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleExport = () => {
    if (!displayedPrompts || displayedPrompts.length === 0) {
      toast({
        title: 'No Prompts to Export',
        description: 'There are no prompts in the current view to export.',
        variant: 'destructive',
      });
      return;
    }

    const dataToExport = displayedPrompts.map((prompt) => ({
      Title: prompt.title,
      Content: prompt.content,
      Category: prompt.category || 'N/A',
      Tags: prompt.tags.join(', '),
      'Is Favorite': prompt.isFavorite ? 'Yes' : 'No',
      'Created At': new Date(prompt.createdAt).toLocaleString(),
      'Updated At': new Date(prompt.updatedAt).toLocaleString(),
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Prompts');
    XLSX.writeFile(wb, 'PromptCraftPro_Prompts.xlsx');
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
        const draggableCats = categories.filter(cat => cat !== 'Uncategorized');
        const oldIndex = draggableCats.indexOf(active.id as string);
        const newIndex = draggableCats.indexOf(over.id as string);
        
        if (oldIndex !== -1 && newIndex !== -1) {
          const reorderedDraggableCats = arrayMove(draggableCats, oldIndex, newIndex);
          const newCategories = [
              ...reorderedDraggableCats, 
              ...categories.filter(c => c === 'Uncategorized')
          ];
          setCategories(newCategories);
        }
    }
  };


  const handleAddCategory = () => {
    if (newCategory.trim()) {
      addCategory(newCategory.trim());
      setNewCategory("");
    }
  };

  const categoryIcons: { [key: string]: React.ReactNode } = {
    "All Prompts": <Menu />,
    "Marketing": <ShoppingBasket />,
    "Code": <Code2 />,
    "Image Generation": <ImageIcon />,
    "Writing": <PenSquare />,
    "SEO": <LineChart />,
    "Productivity": <SlidersHorizontal />,
    "Other": <MoreHorizontal />,
    "Uncategorized": <MoreHorizontal />,
  };

  const getCategoryIcon = (category: string) => {
    return categoryIcons[category] || <MoreHorizontal />;
  }

  const draggableCategories = categories.filter(cat => cat !== 'Uncategorized');

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Logo className="size-7 text-sidebar-primary" />
          <span className="text-lg font-semibold">Prompt Craft Pro</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2 flex-col flex gap-4">
        <div className="space-y-2">
          <Button onClick={createNewPrompt} className="w-full bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
              <PlusCircle className="mr-2 h-4 w-4" />
              New Prompt
          </Button>
          <Button onClick={handleExport} variant="ghost" className="w-full border border-sidebar-border bg-sidebar text-sidebar-foreground hover:bg-sidebar-accent">
            <Download className="mr-2 h-4 w-4" />
            Export to Excel
          </Button>
        </div>
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="px-2 text-xs font-normal text-sidebar-foreground/70">WORKSPACE</SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                <SidebarMenuButton size="sm" onClick={() => setView('Favorites')} isActive={view === 'Favorites'}>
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
                <SidebarMenuButton size="sm" onClick={() => setView('Templates')} isActive={view === 'Templates'}>
                    <LayoutGrid />
                    All Templates
                </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="flex justify-between items-center px-2 text-xs font-normal text-sidebar-foreground/70">
                <span>CATEGORIES</span>
                {isMounted && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button><PlusCircle className="h-4 w-4"/></button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Add New Category</AlertDialogTitle>
                        <AlertDialogDescription>
                          Enter a name for your new category.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category Name" />
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleAddCategory}>Add</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
            </SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton size="sm" isActive={view === 'All Prompts'} onClick={() => setView('All Prompts')}>
                        <Menu />
                        All Prompts
                    </SidebarMenuButton>
                </SidebarMenuItem>
                {isMounted ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={draggableCategories}
                      strategy={verticalListSortingStrategy}
                    >
                      {draggableCategories.map(category => (
                          <SortableMenuItem key={category} id={category}>
                              <SidebarMenuButton size="sm" isActive={view === category} onClick={() => setView(category)}>
                                  {getCategoryIcon(category)}
                                  {category}
                              </SidebarMenuButton>
                          </SortableMenuItem>
                      ))}
                    </SortableContext>
                  </DndContext>
                ) : (
                   draggableCategories.map(category => (
                      <SidebarMenuItem key={category}>
                          <SidebarMenuButton size="sm" isActive={view === category} onClick={() => setView(category)}>
                              {getCategoryIcon(category)}
                              {category}
                          </SidebarMenuButton>
                      </SidebarMenuItem>
                  ))
                )}
                {categories.some(c => c === 'Uncategorized') && (
                  <SidebarMenuItem>
                      <SidebarMenuButton size="sm" isActive={view === 'Uncategorized'} onClick={() => setView('Uncategorized')}>
                          {getCategoryIcon('Uncategorized')}
                          Uncategorized
                      </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
            </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
         <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton size="sm" onClick={() => setView('Trash')} isActive={view === 'Trash'}>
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
