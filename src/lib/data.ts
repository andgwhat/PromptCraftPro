import type { Prompt, User } from './types';

// The mockUser is no longer needed as we are using real authentication
// export const mockUser: User = {
//   id: 'user-1',
//   name: 'Alex Duran',
//   email: 'alex.duran@example.com',
//   avatarUrl: 'https://picsum.photos/seed/100/100/100',
// };

export const mockPrompts: Prompt[] = [
  {
    id: 'prompt-1',
    title: 'Marketing Copy for New Sneaker',
    content: 'Generate five variations of marketing copy for a new eco-friendly sneaker. The target audience is millennials who are environmentally conscious and active on social media. Highlight the shoe\'s sustainable materials and comfortable design. The tone should be upbeat, inspiring, and authentic.',
    category: 'Marketing',
    tags: ['copywriting', 'marketing', 'social-media', 'eco-friendly'],
    isFavorite: true,
    isDeleted: false,
    isTemplate: false,
    userId: 'user-1',
    versions: [
      {
        id: 'v1',
        content: 'Generate marketing copy for a new sneaker.',
        note: 'Initial idea',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prompt-2',
    title: 'Summarize Technical Document',
    content: 'Please summarize the following technical document into a 300-word executive summary. The summary should be accessible to a non-technical audience, focusing on the key findings and business implications. [Paste document here]',
    category: 'Summarization',
    tags: ['summary', 'technical-writing', 'business'],
    isFavorite: false,
    isDeleted: false,
    isTemplate: true,
    userId: 'user-1',
    versions: [],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'prompt-3',
    title: 'Generate Python Code for API call',
    content: 'Write a Python function that makes a GET request to `https://api.example.com/data` and handles potential HTTP errors. The function should use the `requests` library.',
    category: 'Code Generation',
    tags: ['python', 'api', 'code'],
    isFavorite: false,
    isDeleted: false,
    isTemplate: false,
    userId: 'user-1',
    versions: [],
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
];
