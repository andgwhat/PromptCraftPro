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
  Upload,
  ChevronRight,
  ChevronDown,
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
  SidebarMenuAction,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import { useState, useEffect, useRef } from "react";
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
import type { Prompt } from '@/lib/types';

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
  const { createNewPrompt, setView, view, categories, addCategory, setCategories, displayedPrompts, categoryTree, activeSubCategory, setActiveSubCategory, addSubCategory, prompts, addImportedPrompts } = usePrompts();
  const { isMobile, setOpenMobile } = useSidebar();
  const [newCategory, setNewCategory] = useState("");
  const [newSubCategoryName, setNewSubCategoryName] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleCreateNewPrompt = async () => {
    await createNewPrompt();
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const json = XLSX.utils.sheet_to_json(worksheet);

            if (json.length === 0) {
              toast({ title: 'Import Canceled', description: 'The selected Excel file is empty.'});
              return;
            }

            const importedPrompts = json.map((row: any) => {
                const promptData: Record<string, any> = {
                    title: row['Title'] || 'Untitled Imported Prompt',
                    content: row['Content'] || '',
                    category: row['Category'] === 'N/A' ? 'Uncategorized' : row['Category'],
                    tags: row['Tags'] ? (row['Tags'] as string).split(',').map(t => t.trim()).filter(Boolean) : [],
                    isFavorite: row['Is Favorite'] === 'Yes',
                    isDeleted: false,
                    isTemplate: row['Is Template'] === 'Yes',
                };
                if (row['Sub-Category'] && row['Sub-Category'] !== 'N/A') {
                    promptData.subCategory = row['Sub-Category'];
                }
                return promptData;
            }).filter(p => p.title !== 'Untitled Imported Prompt' || p.content !== '');

            if (importedPrompts.length > 0) {
              addImportedPrompts(importedPrompts as Omit<Prompt, 'id' | 'createdAt' | 'updatedAt' | 'versions' | 'userId'>[]);
              toast({ title: 'Import Successful', description: `${importedPrompts.length} prompts have been imported.`});
            } else {
              toast({ title: 'Import Canceled', description: 'No valid prompts found in the file.'});
            }

        } catch (error) {
            console.error("Import error:", error);
            toast({ title: 'Import Failed', description: 'Please check the file format and try again.', variant: 'destructive' });
        } finally {
            if(event.target) event.target.value = '';
        }
    };
    reader.readAsArrayBuffer(file);
  };

  const generateAndDownloadExcel = (promptsToExport: Prompt[] | null, fileName: string) => {
    if (!promptsToExport || promptsToExport.length === 0) {
      toast({
        title: 'No Prompts to Export',
        description: 'There are no prompts in the selected filter to export.',
        variant: 'destructive',
      });
      return;
    }

    const dataToExport = promptsToExport.map((prompt) => ({
      Title: prompt.title,
      Content: prompt.content,
      Category: prompt.category || 'N/A',
      'Sub-Category': prompt.subCategory || 'N/A',
      Tags: prompt.tags.join(', '),
      'Is Favorite': prompt.isFavorite ? 'Yes' : 'No',
      'Is Template': prompt.isTemplate ? 'Yes' : 'No',
      'Created At': new Date(prompt.createdAt).toLocaleString(),
      'Updated At': new Date(prompt.updatedAt).toLocaleString(),
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Prompts');
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  };

  const handleExportCurrentView = () => {
    let viewName = view;
    if (view !== 'All Prompts' && activeSubCategory) {
        viewName = `${view}_${activeSubCategory}`;
    }
    generateAndDownloadExcel(displayedPrompts, `PromptCraftPro_Export_${viewName.replace(/\s+/g, '_')}`);
  }

  const handleExportAll = () => {
    const allNonDeleted = prompts.filter(p => !p.isDeleted);
    generateAndDownloadExcel(allNonDeleted, 'PromptCraftPro_Export_All_Prompts');
  }

  const handleExportFavorites = () => {
    const favorites = prompts.filter(p => p.isFavorite && !p.isDeleted);
    generateAndDownloadExcel(favorites, 'PromptCraftPro_Export_Favorites');
  }

  const handleExportTemplates = () => {
    const templates = prompts.filter(p => p.isTemplate && !p.isDeleted);
    generateAndDownloadExcel(templates, 'PromptCraftPro_Export_Templates');
  }

  const handleExportCategory = (category: string) => {
    const categoryPrompts = prompts.filter(p => p.category === category && !p.isDeleted);
    generateAndDownloadExcel(categoryPrompts, `PromptCraftPro_Export_${category.replace(/\s+/g, '_')}`);
  }

  const handleExportSubCategory = (category: string, subCategory: string) => {
      const subCategoryPrompts = prompts.filter(p => p.category === category && p.subCategory === subCategory && !p.isDeleted);
      generateAndDownloadExcel(subCategoryPrompts, `PromptCraftPro_Export_${category.replace(/\s+/g, '_')}_${subCategory.replace(/\s+/g, '_')}`);
  }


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

  const draggableCategories = categoryTree.filter(c => c.name !== 'Uncategorized');
  const uncategorized = categoryTree.find(c => c.name === 'Uncategorized');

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
        <Button onClick={handleCreateNewPrompt} className="w-full justify-start bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
              <PlusCircle className="mr-2 h-4 w-4" />
              New Prompt
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileImport}
            className="hidden"
            accept=".xlsx, .xls"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full justify-between border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/80">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  <span>Import / Export...</span>
                </div>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64">
              <DropdownMenuLabel>Data Management</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" />
                Import from Excel...
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Download className="mr-2 h-4 w-4" />
                  Export to Excel...
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={handleExportCurrentView}>
                      Export Current View
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleExportAll}>
                      Export All Prompts
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleExportFavorites}>
                      Export Favorites
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleExportTemplates}>
                      Export Templates
                    </DropdownMenuItem>
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        Export by Category
                      </DropdownMenuSubTrigger>
                      <DropdownMenuPortal>
                        <DropdownMenuSubContent>
                          {categoryTree.map(categoryNode => (
                            categoryNode.subCategories.length > 0 ? (
                              <DropdownMenuSub key={categoryNode.name}>
                                <DropdownMenuSubTrigger>{categoryNode.name}</DropdownMenuSubTrigger>
                                <DropdownMenuPortal>
                                  <DropdownMenuSubContent>
                                    <DropdownMenuItem onClick={() => handleExportCategory(categoryNode.name)}>
                                      All in "{categoryNode.name}"
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {categoryNode.subCategories.map(sub => (
                                      <DropdownMenuItem key={sub} onClick={() => handleExportSubCategory(categoryNode.name, sub)}>
                                        {sub}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuSubContent>
                                </DropdownMenuPortal>
                              </DropdownMenuSub>
                            ) : (
                              <DropdownMenuItem key={categoryNode.name} onClick={() => handleExportCategory(categoryNode.name)}>
                                {categoryNode.name}
                              </DropdownMenuItem>
                            )
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuPortal>
                    </DropdownMenuSub>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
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
                      <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category Name" onKeyDown={(e) => {if (e.key === 'Enter') { e.preventDefault(); handleAddCategory(); (e.target as HTMLElement).closest('[role="dialog"]')?.querySelector<HTMLElement>('[data-dialog-close]')?.click() }}} />
                      <AlertDialogFooter>
                        <AlertDialogCancel data-dialog-close>Cancel</AlertDialogCancel>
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
                      items={draggableCategories.map(c => c.name)}
                      strategy={verticalListSortingStrategy}
                    >
                      {draggableCategories.map(categoryNode => (
                          <SortableMenuItem key={categoryNode.name} id={categoryNode.name}>
                            {categoryNode.subCategories.length > 0 ? (
                              <Collapsible>
                                <CollapsibleTrigger asChild className="w-full">
                                    <SidebarMenuButton size="sm" isActive={view === categoryNode.name && !activeSubCategory} onClick={() => setView(categoryNode.name)} className="justify-between pr-8">
                                      <div className="flex flex-1 items-center gap-2 min-w-0">
                                        {getCategoryIcon(categoryNode.name)}
                                        <span className="truncate">{categoryNode.name}</span>
                                      </div>
                                      <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200 data-[state=open]:rotate-90" />
                                    </SidebarMenuButton>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                  <SidebarMenu className="ml-5 mt-1 border-l border-sidebar-border pl-3">
                                    {categoryNode.subCategories.map(sub => (
                                      <SidebarMenuItem key={sub}>
                                        <SidebarMenuButton
                                          size="sm"
                                          className="h-7 font-normal"
                                          isActive={view === categoryNode.name && activeSubCategory === sub}
                                          onClick={() => {
                                            setView(categoryNode.name);
                                            setTimeout(() => setActiveSubCategory(sub), 0)
                                          }}
                                        >
                                          {sub}
                                        </SidebarMenuButton>
                                      </SidebarMenuItem>
                                    ))}
                                  </SidebarMenu>
                                </CollapsibleContent>
                              </Collapsible>
                            ) : (
                              <SidebarMenuButton size="sm" isActive={view === categoryNode.name && !activeSubCategory} onClick={() => setView(categoryNode.name)} className="pr-8">
                                {getCategoryIcon(categoryNode.name)}
                                <span className="truncate">{categoryNode.name}</span>
                              </SidebarMenuButton>
                            )}
                             <AlertDialog onOpenChange={() => setNewSubCategoryName('')}>
                              <AlertDialogTrigger asChild>
                                <SidebarMenuAction showOnHover={true} onClick={(e) => e.stopPropagation()}>
                                  <PlusCircle />
                                </SidebarMenuAction>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Add Sub-category to "{categoryNode.name}"</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Enter a name for the new sub-category.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <Input
                                  placeholder="Sub-category Name"
                                  value={newSubCategoryName}
                                  onChange={(e) => setNewSubCategoryName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      if (newSubCategoryName.trim()) {
                                        addSubCategory(categoryNode.name, newSubCategoryName.trim());
                                        (e.target as HTMLElement).closest('[role="dialog"]')?.querySelector<HTMLElement>('[data-dialog-close]')?.click();
                                      }
                                    }
                                  }}
                                />
                                <AlertDialogFooter>
                                  <AlertDialogCancel data-dialog-close>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={(e) => {
                                      if (!newSubCategoryName.trim()) {
                                        e.preventDefault();
                                        toast({
                                          title: 'Sub-category name cannot be empty.',
                                          variant: 'destructive',
                                        });
                                      } else {
                                        addSubCategory(categoryNode.name, newSubCategoryName.trim());
                                      }
                                    }}
                                  >
                                    Add
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </SortableMenuItem>
                      ))}
                    </SortableContext>
                  </DndContext>
                ) : (
                  null
                )}
                {uncategorized && (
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
