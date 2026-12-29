/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  createdAt: string;
  isPremium: boolean;
  apiUsageCount: number;
  role: 'user' | 'admin';
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  model: string;
  pinned: boolean;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  userId: string;
  sender: 'user' | 'ai';
  text: string;
  createdAt: string;
  attachmentName?: string;
  attachmentData?: string; // base64 or text contents
  attachmentType?: 'image' | 'text' | 'pdf';
  isVoice?: boolean;
}

export interface SupportTicket {
  id: string;
  userId: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface UserFeedback {
  id: string;
  userId: string;
  email: string;
  message: string;
  createdAt: string;
}

export const allTabs = ['landing', 'chat', 'book', 'appointments', 'admin', 'services', 'doctors', 'pharmacy', 'videos', 'lab', 'branches', 'reviews', 'pricing', 'faq', 'contact', 'profile'] as const;
export type ActiveTab = (typeof allTabs)[number];
