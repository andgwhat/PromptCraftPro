import {
  Sidebar,
  SidebarInset,
} from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app/sidebar';
import { Header } from '@/components/app/header';

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <main className="flex-1 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)]">
            {children}
        </main>
      </SidebarInset>
    </>
  );
}
