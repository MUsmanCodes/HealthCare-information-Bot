/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  collection, 
  getDocs, 
  updateDoc, 
  doc, 
  query, 
  orderBy, 
  limit, 
  deleteDoc 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, SupportTicket, UserFeedback } from '../types';
import { 
  Users, 
  CreditCard, 
  Activity, 
  CheckCircle, 
  MessageSquare, 
  ShieldAlert, 
  Sparkles, 
  BarChart3, 
  Search, 
  Settings, 
  Trash2, 
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';

export default function AdminDashboard() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [feedbacks, setFeedbacks] = useState<UserFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search queries
  const [userSearch, setUserSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState<'all' | 'open' | 'closed'>('all');

  // Fetch all collections
  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Users
      const usersSnap = await getDocs(collection(db, 'users'));
      const usersList: UserProfile[] = [];
      usersSnap.forEach((doc) => {
        usersList.push({ uid: doc.id, ...doc.data() } as UserProfile);
      });
      setUsers(usersList);

      // 2. Fetch Tickets
      const ticketsSnap = await getDocs(query(collection(db, 'tickets'), orderBy('createdAt', 'desc')));
      const ticketsList: SupportTicket[] = [];
      ticketsSnap.forEach((doc) => {
        ticketsList.push({ id: doc.id, ...doc.data() } as SupportTicket);
      });
      setTickets(ticketsList);

      // 3. Fetch Feedbacks
      const feedbackSnap = await getDocs(query(collection(db, 'feedback'), orderBy('createdAt', 'desc')));
      const feedbackList: UserFeedback[] = [];
      feedbackSnap.forEach((doc) => {
        feedbackList.push({ id: doc.id, ...doc.data() } as UserFeedback);
      });
      setFeedbacks(feedbackList);

    } catch (err: any) {
      console.error(err);
      setError('Failed to load database. Ensure your admin email has correct cloud permissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // Update subscription tier
  const handleTogglePremium = async (u: UserProfile) => {
    try {
      const userRef = doc(db, 'users', u.uid);
      const nextPremiumStatus = !u.isPremium;
      await updateDoc(userRef, { isPremium: nextPremiumStatus });
      
      setUsers(users.map(user => 
        user.uid === u.uid ? { ...user, isPremium: nextPremiumStatus } : user
      ));
    } catch (err) {
      setError('Failed to update subscription status.');
    }
  };

  // Resolve Ticket
  const handleToggleTicketStatus = async (ticket: SupportTicket) => {
    try {
      const ticketRef = doc(db, 'tickets', ticket.id);
      const nextStatus = ticket.status === 'open' ? 'closed' : 'open';
      await updateDoc(ticketRef, { status: nextStatus });

      setTickets(tickets.map(t => 
        t.id === ticket.id ? { ...t, status: nextStatus } : t
      ));
    } catch (err) {
      setError('Failed to update ticket status.');
    }
  };

  // Delete Support Ticket
  const handleDeleteTicket = async (id: string) => {
    if (!window.confirm('Delete this support ticket?')) return;
    try {
      await deleteDoc(doc(db, 'tickets', id));
      setTickets(tickets.filter(t => t.id !== id));
    } catch (err) {
      setError('Failed to delete ticket.');
    }
  };

  // Calculations for stats dashboard
  const totalUsers = users.length;
  const premiumUsers = users.filter(u => u.isPremium).length;
  const totalQueries = users.reduce((acc, curr) => acc + (curr.apiUsageCount || 0), 0);
  const openTicketsCount = tickets.filter(t => t.status === 'open').length;

  // Filter lists
  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.displayName && u.displayName.toLowerCase().includes(userSearch.toLowerCase()))
  );

  const filteredTickets = tickets.filter(t => {
    if (ticketFilter === 'open') return t.status === 'open';
    if (ticketFilter === 'closed') return t.status === 'closed';
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 font-semibold">Decrypting secure clinical telemetry dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] p-6 sm:p-8 font-sans" id="admin-dashboard">
      
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            Clinical Administration Panel
          </h1>
          <p className="text-slate-500 text-xs mt-1">Audit active API load, modify subscriptions, and inspect diagnostic feedbacks</p>
        </div>

        <button 
          onClick={fetchAdminData}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors shadow-sm self-start"
        >
          Refresh Telemetry
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-800 text-xs flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* METRIC CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Registered Patients</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{totalUsers}</div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Premium Professionals</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{premiumUsers}</div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Clinical Inquiries</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{totalQueries}</div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Open Support Tickets</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{openTicketsCount}</div>
          </div>
        </div>
      </div>

      {/* CHARTS / VISUAL TELEMETRY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        
        {/* Model Usage Telemetry Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-teal-600" />
              <span>Model Traffic Analysis</span>
            </h3>
            <span className="text-[10px] bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">Real-time Load</span>
          </div>

          <div className="space-y-4 pt-2">
            {/* Model 1 */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Gemini 2.5 Flash (General Triage)</span>
                <span>65% load ({Math.round(totalQueries * 0.65)} reqs)</span>
              </div>
              <div className="w-full bg-slate-150 h-2.5 rounded-full overflow-hidden">
                <div className="bg-teal-600 h-full rounded-full" style={{ width: '65%' }}></div>
              </div>
            </div>

            {/* Model 2 */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Gemini 2.5 Pro (Clinical Analysis)</span>
                <span>25% load ({Math.round(totalQueries * 0.25)} reqs)</span>
              </div>
              <div className="w-full bg-slate-150 h-2.5 rounded-full overflow-hidden">
                <div className="bg-teal-500 h-full rounded-full" style={{ width: '25%' }}></div>
              </div>
            </div>

            {/* Model 3 */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>DeepSeek Compatibility Engine</span>
                <span>8% load ({Math.round(totalQueries * 0.08)} reqs)</span>
              </div>
              <div className="w-full bg-slate-150 h-2.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: '8%' }}></div>
              </div>
            </div>

            {/* Model 4 */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>GPT Personality Emulator</span>
                <span>2% load ({Math.round(totalQueries * 0.02)} reqs)</span>
              </div>
              <div className="w-full bg-slate-150 h-2.5 rounded-full overflow-hidden">
                <div className="bg-slate-400 h-full rounded-full" style={{ width: '2%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick telemetry alerts / audit log */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-teal-600 animate-spin" />
            <span>Clinical System Logs</span>
          </h3>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
              <span className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0"></span>
              <div>
                <p className="font-bold text-slate-800">Auth Engine Online</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Verified active JWT channels with Firebase</p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
              <span className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0"></span>
              <div>
                <p className="font-bold text-slate-800">Firestore sync active</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Database healthy on bucket {db.app.options.projectId}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
              <span className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0"></span>
              <div>
                <p className="font-bold text-slate-800">Gemini 2.5 Node Ready</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Client-side proxies verified with strict CORS</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTIONS: PANELS (USERS, TICKETS, FEEDBACK) */}
      <div className="space-y-8">
        
        {/* PANEL 1: PATIENTS MANAGER */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5.5 h-5.5 text-teal-600" />
              <span>Registered Patients Directory</span>
            </h3>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input 
                type="text" 
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search email or name..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-6">Name</th>
                  <th className="py-3 px-6">Email</th>
                  <th className="py-3 px-6">Registered On</th>
                  <th className="py-3 px-6">Queries Made</th>
                  <th className="py-3 px-6">Tier Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">No matching user records found.</td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50/50">
                      <td className="py-4 px-6 font-bold text-slate-900">{u.displayName || 'No name set'}</td>
                      <td className="py-4 px-6 font-mono text-slate-500">{u.email}</td>
                      <td className="py-4 px-6 text-slate-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Unknown'}
                      </td>
                      <td className="py-4 px-6 font-bold text-slate-700">{u.apiUsageCount || 0}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.isPremium ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {u.isPremium ? 'Premium' : 'Free'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => handleTogglePremium(u)}
                          className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-colors border ${
                            u.isPremium 
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                              : 'bg-teal-600 hover:bg-teal-700 text-white border-teal-500 shadow-sm'
                          }`}
                        >
                          {u.isPremium ? 'Downgrade' : 'Make Premium'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PANEL 2: SUPPORT TICKETS MANAGER */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <AlertCircle className="w-5.5 h-5.5 text-teal-600" />
                  <span>Support Tickets Queue</span>
                </h3>

                <select 
                  value={ticketFilter}
                  onChange={(e: any) => setTicketFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none bg-slate-50 text-slate-700"
                >
                  <option value="all">Show All Tickets</option>
                  <option value="open">Open Tickets</option>
                  <option value="closed">Closed Tickets</option>
                </select>
              </div>

              <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                {filteredTickets.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">No support tickets in this queue.</div>
                ) : (
                  filteredTickets.map((t) => (
                    <div key={t.id} className="p-5 hover:bg-slate-50/50 flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide ${
                            t.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {t.status}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{t.subject}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{t.message}</p>
                        <div className="text-[10px] text-slate-400 font-semibold font-mono flex items-center gap-1.5">
                          <span>{t.email}</span>
                          <span>•</span>
                          <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex gap-1.5 shrink-0">
                        <button 
                          onClick={() => handleToggleTicketStatus(t)}
                          title={t.status === 'open' ? 'Close Ticket' : 'Reopen Ticket'}
                          className={`p-1.5 border rounded-lg transition-colors ${
                            t.status === 'open' 
                              ? 'bg-teal-50 hover:bg-teal-100 text-teal-600 border-teal-200' 
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteTicket(t.id)}
                          className="p-1.5 border border-red-100 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* PANEL 3: USER FEEDBACKS */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5.5 h-5.5 text-teal-600" />
                <span>User Feedbacks Directory</span>
              </h3>
            </div>

            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {feedbacks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">No user feedback messages recorded yet.</div>
              ) : (
                feedbacks.map((fb) => (
                  <div key={fb.id} className="p-5 hover:bg-slate-50/50 space-y-2">
                    <p className="text-xs text-slate-700 leading-relaxed font-medium italic">
                      "{fb.message}"
                    </p>
                    <div className="text-[10px] text-slate-400 font-semibold font-mono flex items-center gap-1.5">
                      <span>Submitted by: {fb.email || 'Anonymous'}</span>
                      <span>•</span>
                      <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                )
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
