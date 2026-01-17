export interface User {
  id: string;
  email: string;
  name:string;
  avatarUrl?: string;
}

export interface PromptVersion {
  id: string;
  content: string;
  note?: string;
  timestamp: string;
}

export interface Prompt {
  id: string;
  title: string;
  content: string;
  category?: string;
  subCategory?: string;
  tags: string[];
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt?: string;
  isTemplate: boolean;
  userId?: string;
  versions: PromptVersion[];
  createdAt: string;
  updatedAt: string;
}
