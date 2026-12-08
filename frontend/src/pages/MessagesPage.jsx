import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, MessageSquare, Search, Send, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { messagesAPI } from '../services/api';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';

const idOf = (value) => (typeof value === 'string' ? value : value?._id);

const formatTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

const MessagesPage = () => {
  const { user, role } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  const loadConversations = useCallback(async () => {
    const response = await messagesAPI.getConversations();
    const nextConversations = response.data?.conversations || [];
    setConversations(nextConversations);
    setActiveConversation((current) => {
      if (current && nextConversations.some((item) => item._id === current._id)) {
        return nextConversations.find((item) => item._id === current._id);
      }
      return nextConversations[0] || null;
    });
  }, []);

  const loadMessages = useCallback(async (conversationId) => {
    const response = await messagesAPI.getMessages(conversationId);
    setMessages(response.data?.messages || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([messagesAPI.getConversations(), messagesAPI.getContacts()])
      .then(([conversationResponse, contactResponse]) => {
        if (!active) return;
        const nextConversations = conversationResponse.data?.conversations || [];
        setConversations(nextConversations);
        setContacts(contactResponse.data?.contacts || []);
        setActiveConversation(nextConversations[0] || null);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your messages. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!activeConversation?._id) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    const refresh = () => loadMessages(activeConversation._id)
      .then(() => active && loadConversations())
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not refresh this conversation.');
      });
    refresh();
    const interval = window.setInterval(refresh, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeConversation?._id, loadConversations, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const activeContact = activeConversation?.participants?.find(
    (participant) => idOf(participant) !== idOf(user)
  );

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) => {
      const contact = conversation.participants?.find((participant) => idOf(participant) !== idOf(user));
      return [contact?.name, contact?.role, conversation.lastMessage?.text, conversation.crop?.name]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [conversations, search, user]);

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const participants = new Set(conversations.flatMap((conversation) =>
      (conversation.participants || []).map((participant) => idOf(participant))
    ));
    return contacts.filter((contact) =>
      !participants.has(idOf(contact)) &&
      (!query || `${contact.name} ${contact.role} ${contact.location?.district || ''}`.toLowerCase().includes(query))
    );
  }, [contacts, conversations, search]);

  const startConversation = async (contact) => {
    setError('');
    try {
      const response = await messagesAPI.startConversation({ recipientId: idOf(contact) });
      const conversation = response.data?.conversation;
      if (!conversation) throw new Error('The server did not return a conversation.');
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item._id !== conversation._id),
      ]);
      setActiveConversation(conversation);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not start this conversation.');
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = messageText.trim();
    if (!text || !activeConversation?._id || sending) return;

    setError('');
    setSending(true);
    try {
      const response = await messagesAPI.sendMessage(activeConversation._id, text);
      if (!response.data?.success || !response.data?.message) {
        throw new Error(response.data?.message || 'The message could not be sent.');
      }
      setMessages((current) => [...current, response.data.message]);
      setMessageText('');
      await loadConversations();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Message could not be sent. Please retry.');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your messages..." size="large" />;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-sm font-semibold text-emerald-700">Your {role} workspace</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <MessageSquare className="h-6 w-6 text-emerald-600" /> Messages
          </h1>
          <p className="mt-1 text-sm text-slate-500">Private conversations with farmers, buyers, and transporters.</p>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <section className="grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[320px_1fr]">
        <aside className="flex min-h-0 flex-col border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <h2 className="font-semibold text-slate-900">Conversations</h2>
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                aria-label="Search conversations and contacts"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search people or messages"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredConversations.map((conversation) => {
              const contact = conversation.participants?.find((participant) => idOf(participant) !== idOf(user));
              const selected = conversation._id === activeConversation?._id;
              return (
                <button
                  type="button"
                  key={conversation._id}
                  onClick={() => setActiveConversation(conversation)}
                  className={`flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${
                    selected ? 'bg-emerald-50/70' : ''
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-800">
                    {contact?.name?.slice(0, 1)?.toUpperCase() || '?'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">{contact?.name || 'Contact'}</span>
                      <span className="shrink-0 text-[11px] text-slate-400">{formatTime(conversation.lastMessage?.createdAt || conversation.updatedAt)}</span>
                    </span>
                    <span className="mt-0.5 block text-xs capitalize text-slate-500">{contact?.role || 'Marketplace member'}</span>
                    <span className="mt-1 block truncate text-xs text-slate-500">{conversation.lastMessage?.text || 'Conversation started'}</span>
                    {conversation.unreadCount > 0 && (
                      <span className="mt-1 inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

            {filteredContacts.length > 0 && (
              <div className="p-3">
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Start a conversation</h3>
                {filteredContacts.map((contact) => (
                  <button
                    type="button"
                    key={idOf(contact)}
                    onClick={() => startConversation(contact)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                      {contact.name?.slice(0, 1)?.toUpperCase() || '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800">{contact.name}</span>
                      <span className="block text-xs capitalize text-slate-500">{contact.role}</span>
                    </span>
                    <UserPlus className="h-4 w-4 shrink-0 text-emerald-600" />
                  </button>
                ))}
              </div>
            )}

            {filteredConversations.length === 0 && filteredContacts.length === 0 && (
              <div className="p-5">
                <EmptyState
                  icon={MessageSquare}
                  title="No conversations found"
                  description={contacts.length ? 'Try another search or choose a contact to start a conversation.' : 'There are no other registered marketplace members yet.'}
                />
              </div>
            )}
          </div>
        </aside>

        <section className="flex min-h-[420px] min-w-0 flex-col">
          {activeConversation ? (
            <>
              <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-800">
                  {activeContact?.name?.slice(0, 1)?.toUpperCase() || '?'}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold text-slate-900">{activeContact?.name || 'Conversation'}</h2>
                  <p className="text-xs capitalize text-slate-500">
                    {activeContact?.role || 'Marketplace member'}
                    {activeContact?.location?.district ? ` · ${activeContact.location.district}` : ''}
                  </p>
                </div>
                {activeConversation.crop?.name && (
                  <span className="ml-auto hidden rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 sm:block">
                    {activeConversation.crop.name}
                  </span>
                )}
              </header>

              <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4 sm:p-6">
                {messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">No messages yet. Send the first message below.</p>
                ) : messages.map((message) => {
                  const isOwnMessage = idOf(message.sender) === idOf(user);
                  return (
                    <div key={message._id} className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                      <article className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${
                        isOwnMessage
                          ? 'rounded-br-sm bg-emerald-700 text-white'
                          : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                      }`}>
                        <p className="whitespace-pre-wrap break-words text-sm">{message.text}</p>
                        <time className={`mt-1 block text-right text-[10px] ${isOwnMessage ? 'text-emerald-100' : 'text-slate-400'}`}>
                          {formatTime(message.createdAt)}
                        </time>
                      </article>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-100 p-3 sm:p-4">
                <input
                  aria-label="Write a message"
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  placeholder={`Message ${activeContact?.name || 'contact'}...`}
                  maxLength={2000}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
                <button
                  type="submit"
                  disabled={sending || !messageText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /><span className="hidden sm:inline">{sending ? 'Sending' : 'Send'}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState
                icon={MessageSquare}
                title="Your inbox is ready"
                description="Choose a marketplace member on the left to start a private conversation."
              />
            </div>
          )}
        </section>
      </section>
    </div>
  );
};

export default MessagesPage;
