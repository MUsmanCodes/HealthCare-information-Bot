/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import crypto from 'crypto';
import { healthcareSystemInstruction } from './src/lib/systemInstruction';

dotenv.config();

const app = express();
const PORT = 3000;

// Setup persistent local JSON-based directory for custom user authentication
const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
}

interface SavedUser {
  uid: string;
  email: string;
  passwordHash: string;
  salt: string;
  displayName: string;
  createdAt: string;
  isPremium: boolean;
  apiUsageCount: number;
  role: 'user' | 'admin';
}

interface ActiveSession {
  token: string;
  uid: string;
  expiresAt: number;
}

// In-memory active session lookup
const activeSessions = new Map<string, ActiveSession>();

function getUsers(): SavedUser[] {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function saveUsers(users: SavedUser[]) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Increase JSON payload size limits to handle image uploads cleanly
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Custom Secure Backend Authentication Endpoints
app.post('/api/auth/signup', (req, res) => {
  try {
    const { email, password, displayName, uid } = req.body;
    if (!email || !password || !displayName || !uid) {
      res.status(400).json({ error: 'All fields (email, password, name, uid) are required.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Invalid email address format.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const users = getUsers();
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      res.status(400).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const salt = generateSalt();
    const passwordHash = hashPassword(password, salt);
    const role = email.toLowerCase().includes('admin') ? 'admin' : 'user';

    const newUser: SavedUser = {
      uid,
      email: email.toLowerCase(),
      passwordHash,
      salt,
      displayName,
      createdAt: new Date().toISOString(),
      isPremium: false,
      apiUsageCount: 0,
      role
    };

    users.push(newUser);
    saveUsers(users);

    const token = generateToken();
    activeSessions.set(token, {
      token,
      uid,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hours duration
    });

    const { passwordHash: _, salt: __, ...profile } = newUser;
    res.json({ token, user: profile });
  } catch (err: any) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      res.status(400).json({ error: 'Invalid email or password. Please try again.' });
      return;
    }

    const hash = hashPassword(password, user.salt);
    if (hash !== user.passwordHash) {
      res.status(400).json({ error: 'Invalid email or password. Please try again.' });
      return;
    }

    const token = generateToken();
    activeSessions.set(token, {
      token,
      uid: user.uid,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000
    });

    const { passwordHash: _, salt: __, ...profile } = user;
    res.json({ token, user: profile });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

app.post('/api/auth/me', (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      res.status(401).json({ error: 'No authentication token provided.' });
      return;
    }

    const session = activeSessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      if (session) activeSessions.delete(token);
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.uid === session.uid);
    if (!user) {
      res.status(401).json({ error: 'User profile not found.' });
      return;
    }

    const { passwordHash: _, salt: __, ...profile } = user;
    res.json({ user: profile });
  } catch (err: any) {
    console.error('Session retrieval error:', err);
    res.status(500).json({ error: 'Internal server error verifying session.' });
  }
});

app.post('/api/auth/update-premium', (req, res) => {
  try {
    const { uid, isPremium } = req.body;
    if (!uid) {
      res.status(400).json({ error: 'User ID is required.' });
      return;
    }

    const users = getUsers();
    const userIndex = users.findIndex(u => u.uid === uid);
    if (userIndex === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    users[userIndex].isPremium = isPremium;
    saveUsers(users);

    const { passwordHash: _, salt: __, ...profile } = users[userIndex];
    res.json({ user: profile });
  } catch (err: any) {
    console.error('Update premium error:', err);
    res.status(500).json({ error: 'Internal server error updating premium status.' });
  }
});

app.post('/api/auth/delete', (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) {
      res.status(400).json({ error: 'User ID is required.' });
      return;
    }

    let users = getUsers();
    const userExists = users.some(u => u.uid === uid);
    if (!userExists) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    users = users.filter(u => u.uid !== uid);
    saveUsers(users);

    for (const [token, session] of activeSessions.entries()) {
      if (session.uid === uid) {
        activeSessions.delete(token);
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Internal server error deleting user account.' });
  }
});

let aiInstance: GoogleGenAI | null = null;
function getAI() {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiInstance = new GoogleGenAI({ apiKey: key });
  }
  return aiInstance;
}


// API routes first
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, model, attachment, useWebSearch } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: 'Messages array is required' });
      return;
    }

    const ai = getAI();
    
    // Determine target model and specific personality instructions
    let requestedModel = model || 'gemini-2.5-flash';
    let systemInstruction = healthcareSystemInstruction;

    if (requestedModel === 'gpt-wrapper') {
      requestedModel = 'gemini-2.5-flash';
      systemInstruction += '\n\n[Personality: Simulate a helpful GPT-style assistant. Be concise, highly structured, direct, and slightly formal. Emphasize step-by-step reasoning.]';
    } else if (requestedModel === 'deepseek-wrapper') {
      requestedModel = 'gemini-2.5-flash';
      systemInstruction += '\n\n[Personality: Simulate a DeepSeek-style reasoning assistant. You must perform a deep clinical step-by-step chain-of-thought analysis. Start your response with a clear "<thinking>" block where you reason about the patient symptoms and potential clinical outcomes before delivering your main response.]';
    }

    // Format chat history for GoogleGenAI
    // GoogleGenAI expects list of Content objects { role: 'user'|'model', parts: [{text: '...'}] }
    const contents: any[] = [];

    // Map intermediate messages
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const isLastMessage = i === messages.length - 1;
      
      const parts: any[] = [];
      
      // For user messages, append attachment context if it exists and is on the last message
      if (msg.sender === 'user' && isLastMessage && attachment) {
        if (attachment.type === 'image') {
          // Add text part
          parts.push({ text: msg.text || 'Analyze this health-related image.' });
          
          // Clean base64 header
          const base64Data = attachment.data.split(',')[1] || attachment.data;
          parts.push({
            inlineData: {
              data: base64Data,
              mimeType: attachment.mimeType || 'image/jpeg'
            }
          });
        } else if (attachment.type === 'text' || attachment.type === 'pdf') {
          // Append file text content to message body
          const appendedText = `${msg.text || ''}\n\n[ATTACHED FILE: ${attachment.name}]\n${attachment.data}\n[END OF ATTACHED FILE]`;
          parts.push({ text: appendedText });
        } else {
          parts.push({ text: msg.text || '' });
        }
      } else {
        parts.push({ text: msg.text || '' });
      }

      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: parts
      });
    }

    // Call Gemini API with automatic fallback to gemini-2.5-flash if requestedModel fails (due to quota, tier, or other limits)
    let response;
    let usedModel = requestedModel;
    try {
      response = await ai.models.generateContent({
        model: requestedModel,
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          tools: useWebSearch ? [{ googleSearch: {} }] : [],
        }
      });
    } catch (err: any) {
      console.warn(`[API CHAT] Model "${requestedModel}" failed (Message: ${err.message}). Attempting automatic fallback to "gemini-2.5-flash"...`);
      usedModel = 'gemini-2.5-flash';
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          tools: useWebSearch ? [{ googleSearch: {} }] : [],
        }
      });
    }

    // Extract sources if web search grounding was used
    const candidates = response.candidates;
    const groundingMetadata = candidates?.[0]?.groundingMetadata;
    const sources = groundingMetadata?.groundingChunks?.map((chunk: any) => ({
      title: chunk.web?.title,
      uri: chunk.web?.uri
    })).filter((s: any) => s.title && s.uri) || [];

    res.json({
      text: response.text || 'No response generated.',
      sources: sources,
      actualModelUsed: usedModel
    });

  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

app.post('/api/image-generate', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }

    const ai = getAI();
    
    // Call Imagen-3 for premium illustration generation
    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: `Clean, professional medical or healthcare-themed illustration. ${prompt}. High quality, helpful, clinic grade aesthetic.`,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '1:1',
      },
    });

    const generatedImage = response.generatedImages?.[0];
    if (generatedImage?.image?.imageBytes) {
      const base64Image = `data:image/jpeg;base64,${generatedImage.image.imageBytes}`;
      res.json({ imageUrl: base64Image });
    } else {
      res.status(500).json({ error: 'Failed to generate image' });
    }
  } catch (error: any) {
    console.error('Error in /api/image-generate:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// Vite middleware and static file serving
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

setupServer();
