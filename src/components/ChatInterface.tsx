/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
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
    { title: "Symptom Review", text: "Evaluate mild hypertension symptoms and suggest lifestyle adjustments." },
    { title: "Translate Prescription", text: "Translate instructions for a Metformin prescription into Spanish." },
    { title: "Article Summary", text: "Explain the main findings of a clinical paper regarding Vitamin D." },
    { title: "Health Log Template", text: "Create a 7-day nutritional and blood pressure log template in markdown." }
  ];

  // Error alerts
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Active Interactive Tab in Welcome Screen
  const [activeWelcomeTab, setActiveWelcomeTab] = useState<'tools' | 'ai'>('tools');

  // Appointment Booking form states
  const [bookPatientName, setBookPatientName] = useState(currentUser?.displayName || '');
  const [bookSelectedDoctor, setBookSelectedDoctor] = useState('Dr. Sarah Jenkins');
  const [bookSelectedBranch, setBookSelectedBranch] = useState('Downtown General Branch');
  const [bookDate, setBookDate] = useState('');
  const [bookingSuccessDetails, setBookingSuccessDetails] = useState<any | null>(null);
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  // Pharmacy search
  const [pharmacySearch, setPharmacySearch] = useState('');

  // Doctor list catalog
  const doctorsCatalog = [
    { name: "Dr. Sarah Jenkins", specialty: "Cardiologist", branch: "Downtown General Branch", timings: "Mon-Thu (09:00 AM - 03:00 PM)", fee: "$150", offDays: "Fri-Sun", alternateClinic: "HeartCare Center (Tue 4:00 PM - 7:00 PM)" },
    { name: "Dr. Michael Chen", specialty: "Pediatrician", branch: "Downtown General Branch", timings: "Mon, Wed, Fri (10:00 AM - 05:00 PM)", fee: "$100", offDays: "Tue, Thu, Sat, Sun", alternateClinic: "KidsFirst Clinic (Sat 11:00 AM - 2:00 PM)" },
    { name: "Dr. Elena Rostova", specialty: "Neurologist", branch: "Westside Wellness Branch", timings: "Mon, Tue, Thu (11:00 AM - 04:00 PM)", fee: "$200", offDays: "Wed, Fri, Sat, Sun", alternateClinic: "NeuroHealth Suite (Thu 5:00 PM - 8:00 PM)" },
    { name: "Dr. James Wilson", specialty: "General Physician", branch: "Westside Wellness Branch", timings: "Mon-Fri (08:00 AM - 12:00 PM)", fee: "$80", offDays: "Sat-Sun", alternateClinic: "Family Practice Plus (Mon 2:00 PM - 5:00 PM)" }
  ];

  // Branches details
  const branchesCatalog = [
    { name: "Downtown General Branch", address: "123 Health Ave, Downtown Core", contact: "(555) 100-2000", timing: "24/7 Operations", mapUrl: "https://maps.google.com/?q=Downtown+General+Hospital" },
    { name: "Westside Wellness Branch", address: "456 Care Blvd, Westside Core", contact: "(555) 300-4000", timing: "08:00 AM - 10:00 PM", mapUrl: "https://maps.google.com/?q=Westside+Wellness+Hospital" }
  ];

  // Pharmacy Medicines Inventory
  const medicinesCatalog = [
    { name: "Paracetamol", dosage: "500mg", category: "Pain Relief", description: "Provides relief from mild-to-moderate pain and reduces fever.", stock: "In Stock" },
    { name: "Ibuprofen", dosage: "400mg", category: "Pain & Swelling", description: "Nonsteroidal anti-inflammatory drug (NSAID) to reduce swelling, inflammation, and pain.", stock: "In Stock" },
    { name: "Aspirin", dosage: "81mg", category: "Cardiology Care", description: "Low-dose blood thinner often used for daily cardiovascular support and anti-platelet therapy.", stock: "In Stock" },
    { name: "Amoxicillin", dosage: "500mg", category: "Antibiotics", description: "Penicillin antibiotic used to treat bacterial throat, skin, and sinus infections.", stock: "Prescription Required" },
    { name: "Azithromycin", dosage: "250mg", category: "Antibiotics", description: "Macrolide antibiotic commonly used for respiratory system infections.", stock: "Prescription Required" },
    { name: "Atorvastatin", dosage: "20mg", category: "Cholesterol Control", description: "Statin medication used to prevent cardiovascular disease and lower lipids.", stock: "Prescription Required" },
    { name: "Metformin", dosage: "500mg", category: "Diabetes Support", description: "First-line oral medication for the management of type 2 diabetes.", stock: "Prescription Required" },
    { name: "Lisinopril", dosage: "10mg", category: "Hypertension Support", description: "ACE inhibitor drug used to manage high blood pressure and heart failure conditions.", stock: "Prescription Required" },
    { name: "Cetirizine", dosage: "10mg", category: "Allergy Care", description: "Second-generation antihistamine used in the treatment of hay fever and allergies.", stock: "In Stock" },
    { name: "Loratadine", dosage: "10mg", category: "Allergy Care", description: "Non-drowsy antihistamine for long-term respiratory and sinus allergy symptom relief.", stock: "In Stock" },
    { name: "Albuterol Inhaler", dosage: "90mcg", category: "Pulmonary Support", description: "Bronchodilator that relaxes muscles in the airways and increases air flow to the lungs.", stock: "Prescription Required" }
  ];

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookPatientName) {
      setErrorMsg('Please enter patient full name to generate a token.');
      return;
    }
    if (!bookDate) {
      setErrorMsg('Please select an appointment date.');
      return;
    }
    
    setIsBookingLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    
    try {
      const tokenNum = `#HOSP-${Math.floor(1000 + Math.random() * 9000)}`;
      
      const bookingData = {
        patientName: bookPatientName,
        doctorName: bookSelectedDoctor,
        branchName: bookSelectedBranch,
        appointmentDate: bookDate,
        tokenNumber: tokenNum,
        userId: currentUser?.uid || 'anonymous',
        createdAt: new Date().toISOString(),
        status: 'pending'
      };

      await addDoc(collection(db, 'bookings'), bookingData);

      setBookingSuccessDetails(bookingData);
      setSuccessMsg(`Appointment booked! Token ${tokenNum} generated successfully.`);
      
      if (activeSessionId) {
        await addDoc(collection(db, 'messages'), {
          chatId: activeSessionId,
          userId: currentUser?.uid || 'anonymous',
          sender: 'user',
          text: `I would like to book an appointment with ${bookSelectedDoctor} at ${bookSelectedBranch} for ${bookDate}. Patient name: ${bookPatientName}.`,
          createdAt: new Date().toISOString()
        });

        const feeVal = bookSelectedDoctor.includes('Jenkins') ? '$150' : 
                     bookSelectedDoctor.includes('Chen') ? '$100' : 
                     bookSelectedDoctor.includes('Rostova') ? '$200' : '$80';

        await addDoc(collection(db, 'messages'), {
          chatId: activeSessionId,
          userId: currentUser?.uid || 'anonymous',
          sender: 'ai',
          text: `### 🩺 APPOINTMENT BOOKING & QUEUE TOKEN GENERATED\n\nHello **${bookPatientName}**, I have successfully scheduled your clinical consult and generated your official hospital queue token:\n\n*   **Queue Token Number**: \`${tokenNum}\`\n*   **Doctor**: **${bookSelectedDoctor}**\n*   **Branch**: ${bookSelectedBranch}\n*   **Scheduled Date**: ${bookDate}\n*   **Estimated Consultation Fee**: ${feeVal}\n\nPlease present this token at the front reception of the ${bookSelectedBranch} on the scheduled date. A customer assistant will guide you to the queue room. If you are a practitioner, let us know and we will guide you to the clinical dashboard immediately.\n\nDisclaimer: I am an AI informational hospital assistant. For clinical emergencies or official medical diagnostics/prescriptions, always consult a doctor immediately.`,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      console.error('Error booking appointment in firestore:', err);
      setErrorMsg('Could not book appointment: ' + err.message);
    } finally {
      setIsBookingLoading(false);
    }
  };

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
        if (foundTarget) {
          await deleteDoc(doc(db, 'messages', d.id));
        }
        if (d.id === msg.id) {
          foundTarget = true;
        }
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
    <div className={`flex h-[calc(100vh-4rem)] overflow-hidden font-sans ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`} id="chat-interface">
      
      {/* SIDEBAR: CHAT HISTORY */}
      <aside className={`w-80 shrink-0 border-r flex flex-col justify-between ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      } hidden md:flex`}>
        
        {/* Search & Actions */}
        <div className="p-4 space-y-3 border-b border-inherit">
          <button 
            onClick={handleCreateNewSession}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-bold rounded-lg flex items-center justify-center gap-2 shadow-sm transition-colors text-sm"
          >
            <Plus className="w-5 h-5" />
            <span>New Consultation</span>
          </button>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500 dark:text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clinical chats..."
              className={`w-full pl-10 pr-4 py-2 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                darkMode ? 'bg-slate-800 text-slate-200 border-slate-700' : 'bg-slate-50 text-slate-800 border-slate-200 border'
              }`}
            />
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
              No clinical sessions found.
            </div>
          ) : (
            filteredSessions.map((s) => {
              const isActive = activeSessionId === s.id;
              return (
                <div 
                  key={s.id}
                  onClick={() => setActiveSessionId(s.id)}
                  className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                    isActive 
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-900 dark:text-teal-100 border border-teal-200 dark:border-teal-700' 
                      : darkMode 
                        ? 'hover:bg-slate-800 text-slate-700 dark:text-slate-300' 
                        : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <MessageSquare className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-teal-600' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span className="text-xs font-semibold truncate leading-none">
                      {s.title}
                    </span>
                  </div>

                  {/* Actions (Pin, Rename, Delete) */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => handleTogglePin(s, e)}
                      title={s.pinned ? 'Unpin' : 'Pin chat'}
                      className="p-1 hover:text-teal-600 rounded"
                    >
                      <Pin className={`w-3.5 h-3.5 ${s.pinned ? 'text-teal-600 fill-teal-600' : 'text-slate-500 dark:text-slate-400'}`} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleRenameSession(s); }}
                      title="Rename"
                      className="p-1 hover:text-teal-600 rounded text-slate-500 dark:text-slate-400"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteSession(s, e)}
                      title="Delete"
                      className="p-1 hover:text-red-500 rounded text-slate-500 dark:text-slate-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* User metrics / footer info */}
        <div className={`p-4 border-t border-inherit text-xs space-y-1.5 ${darkMode ? 'text-slate-500 dark:text-slate-400' : 'text-slate-500'}`}>
          <div className="flex items-center justify-between">
            <span>Billing status:</span>
            <span className={`font-bold ${currentUser?.isPremium ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'}`}>
              {currentUser?.isPremium ? 'Professional' : 'Free Tier'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Daily inquiries count:</span>
            <span className="font-semibold">{currentUser?.apiUsageCount || 0}</span>
          </div>
        </div>

      </aside>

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
              <h2 className="text-sm font-bold text-slate-900 dark:text-white font-sans tracking-tight">Healthcare Companion AI</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                <span>Active Model: <strong className="text-teal-600 font-bold">{aiOn ? selectedModel : 'Built-in answers'}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPages && <ConnectAI onChange={setAiOn} />}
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
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Welcome to Healthcare Companion AI</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                  Access live hospital patient utilities below, or use the interactive chatbot directly to search medications, dosages, and ask medical informational questions.
                </p>
              </div>

              {/* INTERACTIVE WELCOME SCREEN TABS */}
              <div className="flex justify-center border-b border-slate-200 dark:border-slate-700 max-w-md mx-auto p-1 bg-slate-50 dark:bg-slate-800 rounded-full border">
                <button
                  type="button"
                  onClick={() => setActiveWelcomeTab('tools')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeWelcomeTab === 'tools'
                      ? 'bg-teal-600 text-white shadow-emerald-glow'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>🏥 Hospital Utilities</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWelcomeTab('ai')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeWelcomeTab === 'ai'
                      ? 'bg-teal-600 text-white shadow-emerald-glow'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>💬 AI Search Prompts</span>
                </button>
              </div>

              {activeWelcomeTab === 'tools' ? (
                <div className="space-y-8 text-left animate-fade-in">
                  
                  {/* BENTO GRID OF CLINICAL FEATURES */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* BOOK APPOINTMENT & GENERATE QUEUE TOKEN */}
                    <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
                        <Calendar className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white  ">Book Consultation & Get Token</h4>
                      </div>

                      {bookingSuccessDetails ? (
                        <div className="bg-teal-50 dark:bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-5 space-y-4 relative overflow-hidden">
                          <div className="absolute top-2 right-2 px-2 py-0.5 bg-emerald-500/20 text-teal-700 dark:text-emerald-400 text-xs  font-bold  rounded">
                            Active Token
                          </div>
                          <div className="text-center space-y-1">
                            <p className="text-xs text-slate-500 dark:text-slate-400   font-bold">Queue Number</p>
                            <h5 className="text-4xl font-bold text-teal-700 dark:text-emerald-400  ">
                              {bookingSuccessDetails.tokenNumber}
                            </h5>
                          </div>

                          <div className="border-t border-slate-200 dark:border-slate-700 pt-3 grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <p className="text-slate-500 text-xs  font-semibold">Patient</p>
                              <p className="font-bold text-slate-900 dark:text-white truncate">{bookingSuccessDetails.patientName}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-xs  font-semibold">Doctor Assigned</p>
                              <p className="font-bold text-slate-900 dark:text-white truncate">{bookingSuccessDetails.doctorName}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-xs  font-semibold">Branch</p>
                              <p className="font-bold text-slate-900 dark:text-white truncate">{bookingSuccessDetails.branchName}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-xs  font-semibold">Scheduled Date</p>
                              <p className="font-bold text-slate-900 dark:text-white">{bookingSuccessDetails.appointmentDate}</p>
                            </div>
                          </div>

                          <div className="bg-slate-100 dark:bg-white/5 p-3 rounded text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center">
                            Please arrive 15 mins before to consult with our customer assistant at the desk. Present this queue number for immediate sorting.
                          </div>

                          <button
                            type="button"
                            onClick={() => setBookingSuccessDetails(null)}
                            className="w-full py-1.5 bg-transparent border border-slate-300 dark:border-white/10 hover:border-white/20 text-slate-700 dark:text-slate-300 rounded text-xs font-semibold cursor-pointer"
                          >
                            Book Another Appointment
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleBookAppointment} className="space-y-3.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs  text-slate-500 dark:text-slate-400 font-bold ">Patient Full Name</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. John Doe"
                                value={bookPatientName}
                                onChange={(e) => setBookPatientName(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg text-xs"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs  text-slate-500 dark:text-slate-400 font-bold ">Schedule Date</label>
                              <input
                                type="date"
                                required
                                value={bookDate}
                                onChange={(e) => setBookDate(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg text-xs cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs  text-slate-500 dark:text-slate-400 font-bold ">Select Physician</label>
                              <select
                                value={bookSelectedDoctor}
                                onChange={(e) => setBookSelectedDoctor(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg text-xs cursor-pointer bg-slate-50 dark:bg-slate-800"
                              >
                                {doctorsCatalog.map((d, i) => (
                                  <option key={i} value={d.name}>
                                    {d.name} ({d.specialty} - {d.fee})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs  text-slate-500 dark:text-slate-400 font-bold ">Hospital Branch</label>
                              <select
                                value={bookSelectedBranch}
                                onChange={(e) => setBookSelectedBranch(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg text-xs cursor-pointer bg-slate-50 dark:bg-slate-800"
                              >
                                {branchesCatalog.map((b, i) => (
                                  <option key={i} value={b.name}>{b.name}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={isBookingLoading}
                            className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs   transition-colors cursor-pointer"
                          >
                            {isBookingLoading ? 'Processing Request...' : 'Generate Ticket & Register Queue'}
                          </button>
                        </form>
                      )}
                    </div>

                    {/* LIVE BRANCHES & MAPS */}
                    <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
                        <MapPin className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white  ">Branch Locations & Maps</h4>
                      </div>

                      <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                        {branchesCatalog.map((branch, idx) => (
                          <div key={idx} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">{branch.name}</h5>
                              <a
                                href={branch.mapUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline flex items-center gap-1"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Google Maps</span>
                              </a>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">{branch.address}</p>
                            <div className="flex justify-between text-xs text-slate-500 pt-1 border-t border-slate-200 dark:border-white/5">
                              <span>Tel: {branch.contact}</span>
                              <span>Hours: {branch.timing}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* DOCTORS TIMINGS, OFF-DAYS, Alternate CLINICS, & FEES */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                      <div className="flex items-center gap-2">
                        <User className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white  ">Active Physicians & Alternate Clinics</h4>
                      </div>
                      <span className="text-xs bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded  font-bold ">
                        Concise Doctor Directory
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold  text-xs ">
                            <th className="py-2.5 px-3">Physician</th>
                            <th className="py-2.5 px-3">Specialty</th>
                            <th className="py-2.5 px-3">Working Hours</th>
                            <th className="py-2.5 px-3">Off Days</th>
                            <th className="py-2.5 px-3 text-right">Fee</th>
                            <th className="py-2.5 px-3">Alternate Clinic (Working Hours)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {doctorsCatalog.map((doctor, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                              <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{doctor.name}</td>
                              <td className="py-3 px-3 text-teal-700 dark:text-teal-400 font-semibold">{doctor.specialty}</td>
                              <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{doctor.timings}</td>
                              <td className="py-3 px-3 text-red-700 dark:text-red-400 font-bold">{doctor.offDays}</td>
                              <td className="py-3 px-3 text-teal-700 dark:text-emerald-400 font-bold text-right">{doctor.fee}</td>
                              <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-xs">{doctor.alternateClinic}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* PHARMACY INVENTORY & MEDICINES INDEX */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
                      <div className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white  ">Medicine Stock & Prescription Index</h4>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <input
                          type="text"
                          placeholder="Filter medicines catalog..."
                          value={pharmacySearch}
                          onChange={(e) => setPharmacySearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto pr-1">
                      {medicinesCatalog
                        .filter(m => m.name.toLowerCase().includes(pharmacySearch.toLowerCase()) || m.category.toLowerCase().includes(pharmacySearch.toLowerCase()))
                        .map((med, idx) => (
                          <div key={idx} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2 hover:border-teal-500/30 transition-all">
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="text-xs font-bold text-slate-900 dark:text-white">{med.name}</h5>
                                <span className="text-xs text-slate-500 dark:text-slate-400 ">{med.dosage} • {med.category}</span>
                              </div>
                              <span className={`text-xs px-1.5 py-0.5 rounded font-bold   ${
                                med.stock === 'In Stock' ? 'bg-emerald-500/10 text-teal-700 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-800 dark:text-amber-400'
                              }`}>
                                {med.stock}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">{med.description}</p>
                          </div>
                        ))}
                    </div>
                  </div>

                </div>
              ) : (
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
              )}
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
                      <span>{isAI ? 'HealthInfo AI Assistant' : (currentUser?.displayName || 'Patient')}</span>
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
                <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">HealthInfo AI is analyzing...</div>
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
                  placeholder="Ask about symptoms, drug dosages, summaries or translate terms..."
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
              <span>Healthcare Information Bot v2.5.0</span>
            </div>

          </div>
        </footer>

      </main>
    </div>
  );
}
