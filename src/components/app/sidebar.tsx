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
  const { createNewPrompt, setView, view, categories, addCategory, setCategories } = usePrompts();
  const [newCategory, setNewCategory] = useState("");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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
        <Button onClick={createNewPrompt} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
            <PlusCircle className="mr-2 h-4 w-4" />
            New Prompt
        </Button>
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
