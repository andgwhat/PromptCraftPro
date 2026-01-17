import { Editor } from '@/components/app/editor';
import { PromptListColumn } from '@/components/app/prompt-list-column';
import { MainLayout } from '@/components/app/main-layout';

export default function Home() {
  return (
    <MainLayout>
        <div className="grid h-full grid-cols-1 md:grid-cols-[minmax(300px,400px)_1fr]">
            <PromptListColumn />
            <Editor />
        </div>
    </MainLayout>
  );
}
