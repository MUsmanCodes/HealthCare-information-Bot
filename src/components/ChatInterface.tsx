/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { createPortal } from 'react-dom';
import { doctors } from '../lib/hospital';
import { bookDoctor } from './Pages';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  setDoc,
  doc, 
  deleteDoc, 
  getDocs 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import robotImage from '../assets/images/friendly_healthcare_robot_1783486438296.jpg';
import { apiFetch, isPages, getAiKey } from '../pages-version/api';
import ConnectAI from '../pages-version/ConnectAI';
import { ChatSession, ChatMessage, UserProfile, ActiveTab } from '../types';
import { 
  MessageSquare, 
  Pin, 
  Trash2, 
  Edit2, 
  Plus, 
  Star, 
  FileText, 
  Image, 
  Mic, 
  MicOff, 
  Download, 
  Send, 
  Share2, 
  Search, 
  Sun, 
  Moon, 
  Sparkles, 
  RotateCcw, 
  Smile, 
  CornerDownRight, 
  ShieldAlert, 
  Info, 
  Check, 
  Image as ImageIcon,
  Cpu,
  Globe,
  PlusCircle,
  Clock,
  User,
  Calendar,
  MapPin,
  Activity
} from 'lucide-react';

interface ChatInterfaceProps {
  currentUser: UserProfile | null;
  onNavigate: (tab: ActiveTab) => void;
}

export default function ChatInterface({ currentUser, onNavigate }: ChatInterfaceProps) {
  // Theme state (local to session/chat)
  const [darkMode, setDarkMode] = useState(false);

  // Firestore lists
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('sidebar-slot')), []);

  // Selection states
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [aiOn, setAiOn] = useState(!isPages || !!getAiKey());

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [editMessageId, setEditMessageId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  // Voice recognition state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // File Upload states
  const [fileAttachment, setFileAttachment] = useState<{
    name: string;
    data: string;
    type: 'image' | 'text' | 'pdf';
    mimeType?: string;
  } | null>(null);
  
  // Emoji list & dropdown toggle
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojis = ['🌡️', '🩺', '💊', '🏥', '🔬', '🧠', '🫀', '🦷', '🩹', '🍏', '🏃', '💧', '😴', '📝', '❓', '✨'];

  // Prompt templates
  const promptTemplates = [
    { title: "Find a doctor", text: "Which doctors are available and what are their fees?" },
    { title: "Appointment", text: "Mujhe appointment book karni hai" },
    { title: "Headache", text: "I have a headache since morning" },
    { title: "Medicine", text: "Paracetamol kis liye hoti hai?" }
  ];

  // Error alerts
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    if (messages.length) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Keyboard shortcuts listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + / to toggle theme
      if (e.ctrlKey && e.key === '/') {
        e.preventDefault();
        setDarkMode(prev => !prev);
      }
      // Esc to clear input or cancel editing
      if (e.key === 'Escape') {
        setEditMessageId(null);
        setFileAttachment(null);
        setShowEmojiPicker(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Web Speech API Initialization
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(prev => prev + ' ' + transcript);
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        setErrorMsg('Microphone access or speech interpretation failed.');
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Subscribe to Chat Sessions from Firestore
  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, 'chats'),
      where('userId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ChatSession[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as ChatSession);
      });
      // Sort: pinned first, then by createdAt desc
      list.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      setSessions(list);

      // Automatically select first chat if none is active
      if (list.length > 0 && !activeSessionId) {
        setActiveSessionId(list[0].id);
      }
    }, (error) => {
      console.error("Sessions subscription error: ", error);
    });

    return () => unsubscribe();
  }, [currentUser, activeSessionId]);

  // Subscribe to Messages of the Active Session
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', activeSessionId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ChatMessage[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as ChatMessage);
      });
      setMessages(list);
    }, (error) => {
      console.error("Messages subscription error: ", error);
    });

    return () => unsubscribe();
  }, [activeSessionId]);

  // Create a brand new session
  const handleCreateNewSession = async () => {
    if (!currentUser) {
      setErrorMsg('Please login to create persistent sessions.');
      onNavigate('profile');
      return;
    }

    try {
      const newChatRef = await addDoc(collection(db, 'chats'), {
        userId: currentUser.uid,
        title: 'New Clinical Chat',
        createdAt: new Date().toISOString(),
        model: selectedModel,
        pinned: false
      });
      setActiveSessionId(newChatRef.id);
      setInputValue('');
      setFileAttachment(null);
    } catch (err: any) {
      setErrorMsg('Failed to create new chat session.');
    }
  };

  // Star / Pin toggle
  const handleTogglePin = async (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const docRef = doc(db, 'chats', session.id);
      await updateDoc(docRef, { pinned: !session.pinned });
    } catch (err) {
      setErrorMsg('Error updating chat pin status.');
    }
  };

  // Delete chat session
  const handleDeleteSession = async (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmDelete = window.confirm(`Delete conversation "${session.title}"?`);
    if (!confirmDelete) return;

    try {
      // 1. Delete session doc
      await deleteDoc(doc(db, 'chats', session.id));
      
      // 2. Query and delete all its messages
      const q = query(collection(db, 'messages'), where('chatId', '==', session.id));
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach(async (d) => {
        await deleteDoc(doc(db, 'messages', d.id));
      });

      if (activeSessionId === session.id) {
        setActiveSessionId(null);
      }
    } catch (err) {
      setErrorMsg('Error deleting session.');
    }
  };

  // Rename session title inline
  const handleRenameSession = async (session: ChatSession) => {
    const newName = window.prompt("Enter new title for this conversation:", session.title);
    if (!newName || newName.trim() === '') return;

    try {
      await updateDoc(doc(db, 'chats', session.id), {
        title: newName.trim()
      });
    } catch (err) {
      setErrorMsg('Error renaming session.');
    }
  };

  // Microphone recording trigger
  const handleMicClick = () => {
    if (!recognitionRef.current) {
      setErrorMsg('Voice transcription is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        setIsListening(true);
        recognitionRef.current.start();
      } catch (err) {
        setIsListening(false);
      }
    }
  };

  // File Attachment reading
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileSizeMb = file.size / (1024 * 1024);
    if (fileSizeMb > 5) {
      setErrorMsg('Attachments must be under 5MB.');
      return;
    }

    // Identify attachment type
    let fileType: 'image' | 'text' | 'pdf' = 'text';
    if (file.type.startsWith('image/')) {
      fileType = 'image';
    } else if (file.name.endsWith('.pdf')) {
      fileType = 'pdf';
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileAttachment({
        name: file.name,
        data: reader.result as string,
        type: fileType,
        mimeType: file.type
      });
    };
    
    if (fileType === 'image') {
      reader.readAsDataURL(file);
    } else {
      // Read text/PDF simulation as text
      reader.readAsText(file);
    }
  };

  // Quick Emoji injector
  const handleEmojiInject = (emoji: string) => {
    setInputValue(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  // Copy message text to clipboard
  const handleCopyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    setSuccessMsg('Transcript copied to clipboard!');
    setTimeout(() => setSuccessMsg(''), 2000);
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const finalVal = textToSend !== undefined ? textToSend : inputValue;
    if (!finalVal.trim() && !fileAttachment) return;

    if (!currentUser) {
      setErrorMsg('Authentication is required to chat.');
      onNavigate('profile');
      return;
    }

    let sessionId = activeSessionId;
    // Create new session if none is selected
    if (!sessionId) {
      try {
        const newChatRef = await addDoc(collection(db, 'chats'), {
          userId: currentUser.uid,
          title: finalVal.slice(0, 30) || 'Clinical Conversation',
          createdAt: new Date().toISOString(),
          model: selectedModel,
          pinned: false
        });
        sessionId = newChatRef.id;
        setActiveSessionId(sessionId);
      } catch (err) {
        setErrorMsg('Error generating chat session.');
        return;
      }
    }

    setErrorMsg('');
    setIsTyping(true);
    setInputValue('');

    const attachmentPayload = fileAttachment ? { ...fileAttachment } : null;
    setFileAttachment(null);

    try {
      // 1. Save user message to Firestore
      const userMsgRef = await addDoc(collection(db, 'messages'), {
        chatId: sessionId,
        userId: currentUser.uid,
        sender: 'user',
        text: finalVal,
        createdAt: new Date().toISOString(),
        attachmentName: attachmentPayload?.name || null,
        attachmentType: attachmentPayload?.type || null,
        attachmentData: attachmentPayload?.data || null,
        isVoice: isListening
      });

      // Update local sessions count
      const userDocRef = doc(db, 'users', currentUser.uid);
      const nextUsageCount = (currentUser.apiUsageCount || 0) + 1;
      try {
        await setDoc(userDocRef, { 
          apiUsageCount: nextUsageCount,
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: currentUser.displayName || 'Patient',
          isPremium: currentUser.isPremium || false,
          role: currentUser.role || 'user'
        }, { merge: true });
      } catch (userDbErr) {
        console.warn('Could not update user apiUsageCount doc in Firestore:', userDbErr);
      }
      currentUser.apiUsageCount = nextUsageCount;

      // 2. Format history to send to backend API
      const messagesSnapshot = await getDocs(query(
        collection(db, 'messages'),
        where('chatId', '==', sessionId),
        orderBy('createdAt', 'asc')
      ));
      
      const historyPayload: any[] = [];
      messagesSnapshot.forEach((mDoc) => {
        const m = mDoc.data();
        historyPayload.push({
          sender: m.sender,
          text: m.text
        });
      });

      // 3. Make server API request
      const response = await apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          model: selectedModel,
          attachment: attachmentPayload,
          useWebSearch: useWebSearch && currentUser.isPremium // web search is premium!
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Server returned an error');
      }

      // Add Sources listing if search grounding returned links
      let aiResponseText = data.text;
      if (data.sources && data.sources.length > 0) {
        aiResponseText += `\n\n**Sources & verified clinical literature:**\n` + 
          data.sources.map((src: any) => `- [${src.title}](${src.uri})`).join('\n');
      }

      // 4. Save AI message to Firestore
      await addDoc(collection(db, 'messages'), {
        chatId: sessionId,
        userId: currentUser.uid,
        sender: 'ai',
        text: aiResponseText,
        createdAt: new Date().toISOString()
      });

      // 5. Auto generate descriptive title if previous title was default
      const sessionDocRef = doc(db, 'chats', sessionId);
      const sessionSnap = await getDocs(query(collection(db, 'messages'), where('chatId', '==', sessionId)));
      if (sessionSnap.size === 2) {
        const generatedTitle = finalVal.slice(0, 30).trim() + '...';
        await updateDoc(sessionDocRef, { title: generatedTitle });
      }

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to connect to the healthcare intelligence service.');
    } finally {
      setIsTyping(false);
    }
  };

  // Edit Message
  const handleStartEdit = (msg: ChatMessage) => {
    setEditMessageId(msg.id);
    setEditValue(msg.text);
  };

  const handleSaveEdit = async (msg: ChatMessage) => {
    if (!editValue.trim()) return;
    setEditMessageId(null);

    try {
      // Update edited message
      await updateDoc(doc(db, 'messages', msg.id), {
        text: editValue.trim()
      });

      // Delete all subsequent messages to restart history from here
      const q = query(
        collection(db, 'messages'),
        where('chatId', '==', activeSessionId),
        orderBy('createdAt', 'asc')
      );
      const snapshot = await getDocs(q);
      let foundTarget = false;
      
      snapshot.forEach(async (d) => {
        if (d.id === msg.id) foundTarget = true;
        if (foundTarget) await deleteDoc(doc(db, 'messages', d.id));
      });

      // Regenerate response with updated edit
      handleSendMessage(editValue);

    } catch (err) {
      setErrorMsg('Error updating message.');
    }
  };

  // Regenerate last response
  const handleRegenerateResponse = async () => {
    if (messages.length < 2) return;
    setIsTyping(true);

    try {
      // 1. Delete last message if it's from AI
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.sender === 'ai') {
        await deleteDoc(doc(db, 'messages', lastMsg.id));
      }

      // 2. Fetch history and request new generation
      const historyPayload = messages.slice(0, -1).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          model: selectedModel,
          useWebSearch: useWebSearch && currentUser?.isPremium
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      // Add sources if search grounding links exist
      let aiResponseText = data.text;
      if (data.sources && data.sources.length > 0) {
        aiResponseText += `\n\n**Sources & verified clinical literature:**\n` + 
          data.sources.map((src: any) => `- [${src.title}](${src.uri})`).join('\n');
      }

      // 3. Save AI response
      await addDoc(collection(db, 'messages'), {
        chatId: activeSessionId,
        userId: currentUser?.uid,
        sender: 'ai',
        text: aiResponseText,
        createdAt: new Date().toISOString()
      });

    } catch (err: any) {
      setErrorMsg('Regeneration failed.');
    } finally {
      setIsTyping(false);
    }
  };

  // Export as PDF using jsPDF
  const handleExportPDF = () => {
    if (messages.length === 0) return;
    
    const docPdf = new jsPDF();
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(18);
    docPdf.text('Healthcare Information Bot - Clinical Transcript', 14, 20);
    
    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(10);
    docPdf.setTextColor(100);
    docPdf.text(`Patient Reference: ${currentUser?.displayName || 'Anonymous'} | Date: ${new Date().toLocaleDateString()}`, 14, 26);
    docPdf.text(`Disclaimer: Informational education report. Always consult your medical physician.`, 14, 31);
    docPdf.line(14, 34, 196, 34);

    let yPosition = 42;
    docPdf.setFontSize(11);
    docPdf.setTextColor(0);

    messages.forEach((msg, idx) => {
      if (yPosition > 270) {
        docPdf.addPage();
        yPosition = 20;
      }

      const senderLabel = msg.sender === 'user' ? 'USER' : 'HEALTHINFO AI';
      docPdf.setFont('helvetica', 'bold');
      docPdf.text(`${senderLabel}:`, 14, yPosition);
      
      docPdf.setFont('helvetica', 'normal');
      const lines = docPdf.splitTextToSize(msg.text, 175);
      
      lines.forEach((line: string) => {
        if (yPosition > 275) {
          docPdf.addPage();
          yPosition = 20;
        }
        docPdf.text(line, 14, yPosition + 5);
        yPosition += 6;
      });
      
      yPosition += 10;
    });

    docPdf.save(`Clinical_Transcript_${activeSessionId?.substr(0, 5)}.pdf`);
    setSuccessMsg('PDF Report exported successfully!');
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  // Export as Markdown
  const handleExportMarkdown = () => {
    if (messages.length === 0) return;

    let content = `# Healthcare Information Bot - Chat Transcript\n\n`;
    content += `**Date:** ${new Date().toLocaleDateString()}\n`;
    content += `**User Profile:** ${currentUser?.displayName || 'Anonymous'}\n`;
    content += `**Clinical Disclaimer:** AI education guide. Consult your doctor.\n\n---\n\n`;

    messages.forEach((msg) => {
      const sender = msg.sender === 'user' ? 'User' : 'HealthInfo Bot (Gemini AI)';
      content += `### **${sender}** (${new Date(msg.createdAt).toLocaleTimeString()})\n\n${msg.text}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Clinical_Transcript_${activeSessionId?.substr(0, 5)}.md`;
    link.click();
    URL.revokeObjectURL(url);
    
    setSuccessMsg('Markdown transcript exported!');
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  // Premium Image Generator within chat
  const handleTriggerPremiumImage = async () => {
    if (!currentUser?.isPremium) {
      setErrorMsg('Medical Graphic Generator is a Professional Premium feature.');
      return;
    }

    const desc = window.prompt("What medical illustration do you want to generate? (e.g., 'Anatomy of human lung', 'Covid-19 cellular vector')");
    if (!desc || desc.trim() === '') return;

    setIsTyping(true);
    try {
      // Call backend imagen generator
      const res = await apiFetch('/api/image-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: desc })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Save user prompt
      await addDoc(collection(db, 'messages'), {
        chatId: activeSessionId,
        userId: currentUser.uid,
        sender: 'user',
        text: `🎨 Illustrate: "${desc}"`,
        createdAt: new Date().toISOString()
      });

      // Save generated image as AI response
      await addDoc(collection(db, 'messages'), {
        chatId: activeSessionId,
        userId: currentUser.uid,
        sender: 'ai',
        text: `Here is the high-resolution medical illustration for: **${desc}**\n\n![${desc}](${data.imageUrl})`,
        createdAt: new Date().toISOString()
      });

    } catch (err: any) {
      setErrorMsg('Graphic generation failed: ' + (err.message || 'Key access error'));
    } finally {
      setIsTyping(false);
    }
  };

  const filteredSessions = sessions.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`flex h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-5rem)] overflow-hidden font-sans ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'text-slate-800'}`} id="chat-interface">
      
      {/* CHAT HISTORY, shown inside the left menu */}
      {slot && createPortal(
        <>
          <div className="p-3 grid gap-2">
            <button data-close onClick={handleCreateNewSession} className="h-11 rounded-xl border-2 border-teal-600 text-teal-800 hover:bg-teal-50 font-semibold flex items-center justify-center gap-2"><Plus className="w-5 h-5" />New Consultation</button>
            <label className="relative"><Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" /><input aria-label="Search chats" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search chats" className="w-full h-10 pl-10 pr-3 rounded-xl bg-slate-100 text-slate-900" /></label>
          </div>
          <ul className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
            {filteredSessions.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Your chats will show here.</li>}
            {filteredSessions.map((s) => (
              <li key={s.id} className={`group flex items-center rounded-xl ${activeSessionId === s.id ? 'bg-teal-100 text-teal-900 font-semibold' : 'hover:bg-slate-100'}`}>
                <button data-close onClick={() => setActiveSessionId(s.id)} className="flex-1 min-w-0 truncate text-left px-3 py-2 text-[15px]">{s.title}</button>
                <button title="Pin" onClick={(e) => handleTogglePin(s, e)} className={`p-1 ${s.pinned ? 'text-teal-700' : 'text-slate-400'}`}><Pin className="w-4 h-4" /></button>
                <button title="Rename" onClick={() => handleRenameSession(s)} className="p-1 text-slate-400 hover:text-teal-700"><Edit2 className="w-4 h-4" /></button>
                <button title="Delete" onClick={(e) => handleDeleteSession(s, e)} className="p-1 mr-1 text-slate-400 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        </>, slot)}

      {/* MAIN PANEL: CHAT WINDOW */}
      <main className="flex-1 min-w-0 flex flex-col justify-between h-full relative">
        
        {/* TOP STATUS BAR */}
        <header className={`px-4 py-3 border-b flex flex-wrap gap-2 items-center justify-between relative ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center">
              <Star className="w-5.5 h-5.5 fill-teal-700 text-teal-700 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white font-sans tracking-tight">Aurora, health assistant</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                <span>Active Model: <strong className="text-teal-600 font-bold">{aiOn ? selectedModel : 'Built-in answers'}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPages && <ConnectAI onChange={setAiOn} />}
            {aiOn && <>
            {/* Model selector dropdown */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg px-2 py-1 text-xs border border-slate-200 dark:border-slate-700">
              <Cpu className="w-3.5 h-3.5 text-teal-600 mr-1.5" />
              <select 
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent border-none text-xs focus:outline-none font-bold text-slate-700 dark:text-slate-300"
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="gemini-2.5-pro">Gemini 2.5 Pro (HQ)</option>
                <option value="gpt-wrapper">GPT Personality</option>
                <option value="deepseek-wrapper">DeepSeek (Reasoning)</option>
              </select>
            </div>

            {/* Premium Grounding Toggle */}
            <button
              onClick={() => {
                if (currentUser?.isPremium) {
                  setUseWebSearch(prev => !prev);
                } else {
                  setErrorMsg('Web search grounding requires Professional Premium.');
                }
              }}
              title="Ground AI responses in real-time web CDC search (Premium)"
              className={`p-2 rounded-lg flex items-center gap-1.5 border transition-all text-xs font-bold ${
                useWebSearch && currentUser?.isPremium
                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">CDC Grounding</span>
            </button>

            </>}

            {/* Dark/Light mode toggle */}
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-800 text-slate-500 rounded-lg transition-colors"
              title="Toggle Dark/Light Mode (Ctrl + /)"
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* Export Actions */}
            <div className="relative group">
              <button className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 rounded-lg flex items-center gap-1.5">
                <Download className="w-4.5 h-4.5" />
              </button>
              <div className="absolute right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1.5 w-36 hidden group-hover:block z-50">
                <button 
                  onClick={handleExportPDF}
                  className="w-full text-left px-4 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2"
                >
                  <FileText className="w-4 h-4 text-red-500" />
                  <span>Export PDF</span>
                </button>
                <button 
                  onClick={handleExportMarkdown}
                  className="w-full text-left px-4 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4 text-teal-600" />
                  <span>Export MD</span>
                </button>
              </div>
            </div>

          </div>
        </header>

        {/* MESSAGES VIEWPORT */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-100 rounded-lg text-red-700 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button onClick={() => setErrorMsg('')} className="text-xs hover:underline font-bold">Dismiss</button>
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 bg-teal-50 border border-teal-100 rounded-lg text-teal-800 text-xs flex items-center gap-2">
              <Check className="w-4.5 h-4.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Clinician disclaimer widget */}
          <div className="p-4 bg-teal-50/50 border border-teal-100 rounded-xl text-xs text-teal-800 flex gap-3">
            <Info className="w-5.5 h-5.5 text-teal-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Clinical Educational Tool Disclaimer</p>
              <p className="leading-relaxed">
                This platform utilizes generative AI for medical dictionary search, symptom analysis summaries, translation assistance, and health report formatting. It does NOT generate clinical diagnosis or custom pharmaceutical recipes. Always consult a qualified physician in case of emergencies.
              </p>
            </div>
          </div>

          {messages.length === 0 ? (
            // Empty State (Interactive Patient Dashboard / AI Prompts Toggle)
            <div className="max-w-4xl mx-auto py-8 text-center space-y-8 animate-fade-in">
              {/* Friendly Mascot Robot display inside ChatWelcome */}
              <div className="flex justify-center">
                <div className="relative group">
                  <div className="absolute inset-0 bg-teal-500/10 rounded-full blur-xl group-hover:bg-teal-500/20 transition-all duration-500"></div>
                  <img 
                    src={robotImage} 
                    alt="Friendly Robot Healthcare Assistant" 
                    className="w-24 h-24 rounded-full border-2 border-teal-500/20 object-cover shadow-[0_0_20px_rgba(20,184,166,0.15)] relative z-10 hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute bottom-1 right-2 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-950 rounded-full z-20 animate-pulse"></span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Hello, I am Aurora</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                  Ask about doctors, symptoms or medicines in English or Roman Urdu, or start with one of these.
                </p>
              </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left animate-fade-in max-w-2xl mx-auto">
                  {promptTemplates.map((template, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setInputValue(template.text);
                        handleSendMessage(template.text);
                      }}
                      className="p-4 rounded-xl text-left border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-800 cursor-pointer transition-all shadow-sm"
                    >
                      <div className="text-xs font-bold text-teal-700 dark:text-teal-400 mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{template.title}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{template.text}</p>
                    </button>
                  ))}
                </div>
            </div>
          ) : (
            // Messages Bubbles
            messages.map((msg) => {
              const isAI = msg.sender === 'ai';
              const isEditing = editMessageId === msg.id;

              return (
                <div 
                  key={msg.id}
                  className={`flex gap-4 max-w-4xl mx-auto ${
                    isAI ? 'justify-start' : 'justify-start flex-row-reverse'
                  }`}
                >
                  {/* Avatar */}
                  {isAI ? (
                    <img 
                      src={robotImage} 
                      alt="AI" 
                      className="w-9 h-9 rounded-full object-cover shadow-sm border border-teal-500/30 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm border bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      <User className="w-5 h-5" />
                    </div>
                  )}

                  {/* Bubble body */}
                  <div className="space-y-1 max-w-[80%]">
                    <div className={`flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold ${
                      isAI ? 'justify-start' : 'justify-end'
                    }`}>
                      <span>{isAI ? 'Aurora' : (currentUser?.displayName || 'Patient')}</span>
                      <span>•</span>
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>

                    <div className={`p-4 rounded-2xl shadow-sm border ${
                      isAI 
                        ? darkMode 
                          ? 'bg-slate-900 border-slate-800 text-slate-100' 
                          : 'bg-white border-slate-200 text-slate-800'
                        : 'bg-teal-600 text-white border-teal-500'
                    }`}>
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea 
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-full p-2 text-xs text-slate-900 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-teal-500"
                            rows={3}
                          />
                          <div className="flex gap-2 justify-end">
                            <button 
                              onClick={() => setEditMessageId(null)}
                              className="px-2.5 py-1 bg-slate-200 text-slate-700 font-bold text-xs rounded"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={() => handleSaveEdit(msg)}
                              className="px-2.5 py-1 bg-teal-600 text-white font-bold text-xs rounded"
                            >
                              Save & Regenerate
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[15px] leading-relaxed prose prose-sm dark:prose-invert">
                          {/* File Attachment Header if inside user bubble */}
                          {!isAI && msg.attachmentName && (
                            <div className="mb-2 p-2 bg-teal-700/50 border border-teal-600 rounded flex items-center gap-2">
                              <FileText className="w-4 h-4 shrink-0" />
                              <span className=" truncate">{msg.attachmentName}</span>
                            </div>
                          )}

                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                        </div>
                      )}
                    </div>

                    {/* Quick copy, edit actions */}
                    {!isEditing && (
                      <div className={`flex gap-3 text-xs text-slate-500 dark:text-slate-400 ${
                        isAI ? 'justify-start' : 'justify-end'
                      }`}>
                        {isAI ? (
                          <>
                            <button 
                              onClick={() => handleCopyMessage(msg.text)}
                              className="hover:text-teal-600 font-bold"
                            >
                              Copy
                            </button>
                            <button 
                              onClick={handleRegenerateResponse}
                              className="hover:text-teal-600 font-bold flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Regenerate</span>
                            </button>
                          </>
                        ) : (
                          <button 
                            onClick={() => handleStartEdit(msg)}
                            className="hover:text-teal-600 font-bold"
                          >
                            Edit Query
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Typing animation bubble */}
          {isTyping && (
            <div className="flex gap-4 max-w-4xl mx-auto justify-start">
              <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <Star className="w-5 h-5 fill-teal-700 text-teal-700 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Aurora is typing...</div>
                <div className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border dark:border-slate-800 flex items-center gap-1.5`}>
                  <div className="w-1.5 h-1.5 bg-teal-600 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-teal-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-teal-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* INPUT FORM CONTROLLER */}
        <footer className={`p-4 border-t ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          
          <div className="max-w-4xl mx-auto space-y-3">
            
            {/* Sticky Error alert to prevent invisible scrolled errors */}
            {errorMsg && (
              <div className="p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 rounded-lg text-red-700 dark:text-red-300 text-xs flex items-center justify-between animate-fade-in shadow-sm">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
                <button onClick={() => setErrorMsg('')} className="text-xs hover:underline font-bold shrink-0">Dismiss</button>
              </div>
            )}
            
            {/* Attachment preview strip */}
            {fileAttachment && (
              <div className="flex items-center justify-between p-2.5 bg-teal-50 border border-teal-100 rounded-lg text-xs text-teal-850">
                <div className="flex items-center gap-2 overflow-hidden">
                  {fileAttachment.type === 'image' ? <Image className="w-4.5 h-4.5 text-teal-600" /> : <FileText className="w-4.5 h-4.5 text-teal-600" />}
                  <span className="font-semibold  truncate">{fileAttachment.name}</span>
                </div>
                <button 
                  onClick={() => setFileAttachment(null)}
                  className="p-1 hover:bg-teal-100 rounded text-teal-800 font-bold text-xs"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto">
              {['Doctor timings', 'Book appointment', 'Mujhe bukhar hai', 'Branches', 'Medicines'].map((t) => (
                <button key={t} disabled={isTyping} onClick={() => handleSendMessage(t)} className="shrink-0 px-3.5 h-9 rounded-full border border-teal-300 dark:border-teal-700 text-sm font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900">{t}</button>
              ))}
            </div>
            <div className="flex items-end gap-2.5 relative">
              {/* Voice recognition */}
              <button 
                onClick={handleMicClick}
                title={isListening ? 'Stop listening' : 'Start voice transcription (Voice Input)'}
                className={`p-3 rounded-xl transition-colors ${
                  isListening 
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* File Attachment Trigger */}
              <button 
                onClick={() => fileInputRef.current?.click()}
                title="Attach health logs, clinical abstracts or patient charts (PDF/TXT/Images)"
                className="p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 rounded-xl transition-colors"
              >
                <PlusCircle className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,text/plain,.pdf"
                className="hidden" 
              />

              {/* Graphic Generator for Premium Users */}
              {currentUser?.isPremium && (
                <button
                  onClick={handleTriggerPremiumImage}
                  title="Generate high-resolution clinical vector illustration (Imagen Premium)"
                  className="p-3 bg-teal-100 hover:bg-teal-200 text-teal-700 rounded-xl transition-colors"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
              )}

              {/* Message text field */}
              <div className="flex-1 relative">
                <input 
                  type="text" 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask in English or Roman Urdu"
                  className={`w-full px-4 py-3 pr-10 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    darkMode 
                      ? 'bg-slate-800 text-slate-100 border-slate-700' 
                      : 'bg-slate-50 text-slate-900 border-slate-200 border'
                  }`}
                />

                {/* Emoji Menu Trigger */}
                <button 
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-600 p-1"
                >
                  <Smile className="w-4.5 h-4.5" />
                </button>

                {/* Floating Emoji Selector */}
                {showEmojiPicker && (
                  <div className="absolute bottom-14 right-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-2.5 grid grid-cols-4 gap-2 z-50">
                    {emojis.map(e => (
                      <button 
                        key={e} 
                        onClick={() => handleEmojiInject(e)}
                        className="text-lg hover:scale-125 transition-transform"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Send Submit Button */}
              <button 
                onClick={() => handleSendMessage()}
                disabled={isTyping}
                className="p-3 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white rounded-xl shadow-md transition-colors disabled:bg-slate-300"
              >
                <Send className="w-5 h-5" />
              </button>

            </div>

            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium px-1">
              <span>Press <strong>Enter</strong> to submit, <strong>Ctrl + /</strong> to toggle Dark/Light</span>
              <span>Answers are general information</span>
            </div>

          </div>
        </footer>

      </main>
      <aside className={`hidden xl:flex w-76 shrink-0 flex-col gap-6 overflow-y-auto border-l p-5 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white/85 border-slate-300'}`}>
        <section><h2 className="font-bold">Ask about</h2><ul className="mt-3 flex flex-wrap gap-2">{['Mujhe bukhar hai', 'Sar mein dard', 'Skin allergy', 'Back pain', 'Aankh mein dard', 'Lab test prices', 'Medicine list', 'Branches'].map((q) => <li key={q}><button disabled={isTyping} onClick={() => handleSendMessage(q)} className="h-10 px-4 rounded-full bg-mist hover:bg-slate-200 text-slate-800 text-[15px]">{q}</button></li>)}</ul></section>
        <section><h2 className="font-bold">Doctors today</h2><ul className="mt-3 grid gap-3">{doctors.filter((d) => d.days.includes(new Date().getDay())).map((d) => <li key={d.name}><button onClick={() => bookDoctor(d.name)} className="flex items-center gap-3 text-left leading-snug"><img src={d.photo(100, 100)} alt="" className="w-12 h-12 rounded-full object-cover bg-slate-200" /><span><b className="block">{d.name}</b>{d.hours}</span></button></li>)}</ul></section>
        <p className="mt-auto rounded-xl bg-red-50 text-red-900 p-4">Chest pain, trouble breathing or heavy bleeding? Call <a href="tel:1122" className="font-bold underline">1122</a> now.</p>
      </aside>
    </div>
  );
}
