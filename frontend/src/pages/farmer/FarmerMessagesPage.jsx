import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { messagesAPI } from '../../services/api';
import { 
  MessageSquare, 
  Send, 
  User, 
  Sprout, 
  Clock, 
  RefreshCw, 
  CheckCheck,
  AlertCircle 
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const FarmerMessagesPage = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newText, setNewText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchConversations = async () => {
    try {
      const res = await messagesAPI.getConversations();
      if (res.data?.conversations) {
        setConversations(res.data.conversations);
        if (!activeConv && res.data.conversations.length > 0) {
          setActiveConv(res.data.conversations[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const res = await messagesAPI.getMessages(convId);
      if (res.data?.messages) {
        setMessages(res.data.messages);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (activeConv?._id) {
      fetchMessages(activeConv._id);
      // Polling interval: refresh active thread every 6 seconds
      const interval = setInterval(() => {
        fetchMessages(activeConv._id);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [activeConv]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newText.trim() || !activeConv?._id) return;

    setSending(true);
    try {
      const res = await messagesAPI.sendMessage(activeConv._id, newText.trim());
      if (res.data?.success) {
        setMessages((prev) => [...prev, res.data.message]);
        setNewText('');
        fetchConversations();
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const getRecipient = (conv) => {
    return conv.participants?.find((p) => p._id !== user?._id) || { name: 'Buyer' };
  };

  if (loading) {
    return <LoadingSpinner message="Opening farmer message inbox..." size="large" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="border-b border-slate-200 pb-5">
          <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Buyer Communications</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Farmer - Buyer In-App Messages
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Communicate directly with interested wholesale traders, discuss crop inspection, and coordinate dispatch.
          </p>
        </div>

        {conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No active conversations yet"
            description="When buyers submit offers or message you about your crops, threads will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden h-[650px]">
            
            {/* Conversations List (4 cols) */}
            <div className="lg:col-span-4 border-r border-slate-200 flex flex-col h-full bg-slate-50/50">
              <div className="p-4 border-b border-slate-200 bg-white">
                <h3 className="text-sm font-bold text-slate-800">
                  Active Conversations ({conversations.length})
                </h3>
                <p className="text-[11px] text-slate-400">Direct mandi buyer threads</p>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {conversations.map((conv) => {
                  const recipient = getRecipient(conv);
                  const isSelected = activeConv?._id === conv._id;

                  return (
                    <button
                      key={conv._id}
                      onClick={() => setActiveConv(conv)}
                      className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                        isSelected ? 'bg-emerald-50/80 border-l-4 border-emerald-600' : 'hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                        {recipient.name?.charAt(0) || 'B'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {recipient.name}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {conv.updatedAt ? new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        {conv.crop && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-medium inline-block mb-1">
                            🌱 {conv.crop.name}
                          </span>
                        )}
                        <p className="text-[11px] text-slate-500 truncate">
                          {conv.lastMessage?.text || 'Conversation opened'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chat Thread (8 cols) */}
            <div className="lg:col-span-8 flex flex-col h-full bg-white">
              {activeConv ? (
                <>
                  {/* Thread Top Bar */}
                  <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/30">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        {getRecipient(activeConv).name?.charAt(0) || 'B'}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {getRecipient(activeConv).name}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {getRecipient(activeConv).phone || 'APMC Wholesale Trader'}
                        </p>
                      </div>
                    </div>

                    {activeConv.crop && (
                      <div className="text-right text-xs bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                        <span className="text-slate-500">Regarding: </span>
                        <strong className="text-emerald-800">{activeConv.crop.name}</strong>
                      </div>
                    )}
                  </div>

                  {/* Messages Bubble Area */}
                  <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3">
                    {messages.map((m) => {
                      const isMe = m.sender?._id === user?._id || m.sender === user?._id;

                      return (
                        <div
                          key={m._id}
                          className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[75%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                              isMe
                                ? 'bg-emerald-600 text-white rounded-br-none shadow-sm'
                                : 'bg-slate-100 text-slate-800 rounded-tl-none'
                            }`}
                          >
                            <p>{m.text}</p>
                            <div className="text-[10px] opacity-70 text-right mt-1">
                              {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Message Input Bar */}
                  <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 flex gap-2">
                    <input
                      type="text"
                      value={newText}
                      onChange={(e) => setNewText(e.target.value)}
                      placeholder="Type your message to buyer..."
                      className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={sending || !newText.trim()}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
                  Select a conversation from the left to view messages
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default FarmerMessagesPage;
