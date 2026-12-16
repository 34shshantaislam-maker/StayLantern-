import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp, CONTACT } from './context.jsx';
import { useAuth } from './auth.jsx';
import { api, apiErrorText } from './api.js';
import { L } from './pages/booking.jsx';

// Live chat widget for guests and logged-in users (EN/BN). Polls for replies
// and shows an unread badge; the thread survives page reloads via localStorage.
export function ChatWidget() {
  const { lang } = useApp();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sl-chat') || 'null'); } catch { return null; }
  });
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('open');
  const [unread, setUnread] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const fabRef = useRef(null);
  const closeChat = useCallback(() => {
    setOpen(false);
    fabRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeChat(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, closeChat]);

  const load = useCallback(async (peek = false) => {
    if (!thread?.id) return;
    try {
      const data = await api(`/api/chat/threads/${thread.id}?guestToken=${thread.guestToken}${peek ? '&peek=1' : ''}`);
      setMessages(data.messages);
      setStatus(data.thread.status);
      setUnread(peek ? data.thread.unreadGuest : 0);
      setError('');
    } catch (err) {
      if (!peek) setError(apiErrorText(err, lang));
    }
  }, [thread, lang]);

  useEffect(() => { load(true); }, [load]);
  useEffect(() => {
    const timer = setInterval(() => load(!open), open ? 5000 : 15000);
    return () => clearInterval(timer);
  }, [load, open]);
  useEffect(() => {
    if (open) load(false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  const start = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = await api('/api/chat/threads', {
        method: 'POST',
        body: {
          name: form.name || user?.name || '', email: form.email || user?.email || '',
          message: form.message, lang,
        },
      });
      const saved = { id: data.thread.id, guestToken: data.guestToken };
      localStorage.setItem('sl-chat', JSON.stringify(saved));
      setThread(saved);
      setMessages(data.messages);
      setStatus(data.thread.status);
      setForm({ ...form, message: '' });
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true); setError('');
    try {
      const data = await api(`/api/chat/threads/${thread.id}/messages`, {
        method: 'POST', body: { body: draft, guestToken: thread.guestToken },
      });
      setMessages((rows) => [...rows, data.message]);
      setStatus(data.thread.status);
      setDraft('');
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <div className="chat-widget">
      {open ? (
        <section id="chat-panel" className="chat-panel" role="dialog"
          aria-label={L(lang, 'Live chat', 'লাইভ চ্যাট')}>
          <header className="chat-head">
            <div>
              <strong>{L(lang, 'StayLantern support', 'StayLantern সাপোর্ট')}</strong>
              <span>{L(lang, 'We usually reply within a few hours. Urgent? Call', 'সাধারণত কয়েক ঘণ্টার মধ্যে উত্তর দিই। জরুরি? কল করুন')}{' '}
                <a href={CONTACT.phoneHref}>{CONTACT.phone}</a></span>
            </div>
            <button type="button" aria-label={L(lang, 'Close chat', 'চ্যাট বন্ধ করুন')}
              onClick={closeChat}>×</button>
          </header>
          {!thread ? (
            <form className="chat-start" onSubmit={start}>
              <p>{L(lang, 'Ask us anything about hotels, prices or your booking.',
                'হোটেল, দাম বা আপনার বুকিং নিয়ে যেকোনো প্রশ্ন করুন।')}</p>
              <input aria-label={L(lang, 'Your name', 'আপনার নাম')} value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={user?.name || L(lang, 'Your name', 'আপনার নাম')} />
              <input aria-label={L(lang, 'Your email', 'আপনার ইমেইল')} type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={user?.email || L(lang, 'Email (for our reply)', 'ইমেইল (উত্তরের জন্য)')} />
              <textarea aria-label={L(lang, 'Message', 'মেসেজ')} required rows="3" value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={L(lang, 'How can we help?', 'কীভাবে সাহায্য করতে পারি?')} />
              {error ? <div className="notice warn">{error}</div> : null}
              <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
                {busy ? L(lang, 'Sending…', 'পাঠানো হচ্ছে…') : L(lang, 'Start chat', 'চ্যাট শুরু করুন')}
              </button>
            </form>
          ) : (
            <>
              <div className="chat-messages" ref={listRef} role="log" aria-live="polite"
                aria-label={L(lang, 'Chat messages', 'চ্যাট মেসেজ')}>
                {messages.map((m) => (
                  <div key={m.id} className={`chat-msg ${m.sender}`}>
                    <span className="chat-msg-name">
                      {m.sender === 'staff' ? (m.senderName || 'StayLantern') : L(lang, 'You', 'আপনি')}
                    </span>
                    <p>{m.body}</p>
                    <span className="chat-msg-time">
                      {new Date(m.createdAt).toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB',
                        { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
                {status === 'closed' ? (
                  <p className="form-note">{L(lang, 'This chat was closed by support. Send a message to reopen it.',
                    'সাপোর্ট এই চ্যাট বন্ধ করেছে। আবার খুলতে মেসেজ পাঠান।')}</p>
                ) : null}
              </div>
              {error ? <div className="notice warn chat-error">{error}</div> : null}
              <form className="chat-send" onSubmit={send}>
                <input aria-label={L(lang, 'Type a message', 'মেসেজ লিখুন')} value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={L(lang, 'Type a message…', 'মেসেজ লিখুন…')} />
                <button type="submit" className="btn btn-gold btn-sm" disabled={busy || !draft.trim()}>
                  {L(lang, 'Send', 'পাঠান')}
                </button>
              </form>
            </>
          )}
        </section>
      ) : null}
      <button type="button" className="chat-fab" ref={fabRef} onClick={() => setOpen(!open)}
        aria-expanded={open} aria-controls="chat-panel"
        aria-label={open ? L(lang, 'Close live chat', 'লাইভ চ্যাট বন্ধ করুন')
          : L(lang, 'Open live chat', 'লাইভ চ্যাট খুলুন')}>
        <span aria-hidden="true">💬</span> {L(lang, 'Chat', 'চ্যাট')}
        {unread > 0 ? <span className="chat-badge">{unread}</span> : null}
      </button>
    </div>
  );
}
