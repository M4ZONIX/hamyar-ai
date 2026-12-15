import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'hamyar-ai-conversations-v1';
const starterPrompts = [
  { icon: '✍️', title: 'نوشتن و تولید محتوا', text: 'برای یک کسب‌وکار کوچک، یک متن تبلیغاتی جذاب بنویس.' },
  { icon: '💡', title: 'ایده‌پردازی', text: 'برای راه‌اندازی یک کسب‌وکار اینترنتی کم‌هزینه چند ایده بده.' },
  { icon: '💻', title: 'برنامه‌نویسی', text: 'مفاهیم اصلی HTML و CSS را با یک مثال ساده توضیح بده.' },
  { icon: '📚', title: 'یادگیری و آموزش', text: 'یک برنامه هفت‌روزه برای یادگیری زبان انگلیسی طراحی کن.' },
];

function makeConversation() {
  return { id: crypto.randomUUID(), title: 'گفت‌وگوی جدید', messages: [], updatedAt: Date.now() };
}

export default function App() {
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : [makeConversation()];
    } catch { return [makeConversation()]; }
  });
  const [activeId, setActiveId] = useState(() => conversations[0]?.id);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const textareaRef = useRef(null);
  const bottomRef = useRef(null);
  const active = conversations.find((c) => c.id === activeId) || conversations[0];
  const messages = active?.messages || [];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function updateActive(updater) {
    setConversations((old) => old.map((c) => c.id === activeId ? updater(c) : c));
  }

  function newChat() {
    const chat = makeConversation();
    setConversations((old) => [chat, ...old]);
    setActiveId(chat.id);
    setInput('');
    setNotice('');
    setSidebarOpen(false);
  }

  function deleteChat(id) {
    setConversations((old) => {
      const remaining = old.filter((c) => c.id !== id);
      if (remaining.length) return remaining;
      return [makeConversation()];
    });
    if (activeId === id) {
      const next = conversations.find((c) => c.id !== id);
      setActiveId(next?.id || undefined);
      if (!next) {
        const replacement = makeConversation();
        setConversations([replacement]);
        setActiveId(replacement.id);
      }
    }
  }

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading || !active) return;
    setNotice('');
    setInput('');
    const chatId = active.id;
    const nextMessages = [...messages, { role: 'user', content }];
    setConversations((old) => old.map((c) => c.id === chatId ? ({
      ...c,
      title: c.messages.length ? c.title : content.slice(0, 34) + (content.length > 34 ? '…' : ''),
      messages: nextMessages,
      updatedAt: Date.now(),
    }) : c));
    setLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-24) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'پاسخی از سرویس هوش مصنوعی دریافت نشد.');
      const answer = data.reply || data.choices?.[0]?.message?.content;
      if (!answer) throw new Error('پاسخ دریافتی خالی بود. دوباره تلاش کن.');
      setConversations((old) => old.map((c) => c.id === chatId ? ({
        ...c,
        messages: [...c.messages, { role: 'assistant', content: answer, model: data.model || '' }],
        updatedAt: Date.now(),
      }) : c));
    } catch (error) {
      setNotice(error.message || 'خطای نامشخصی رخ داد.');
      setConversations((old) => old.map((c) => c.id === chatId ? ({ ...c, messages: c.messages.filter((m, i) => !(i === c.messages.length - 1 && m.role === 'user' && m.content === content)) }) : c));
      setInput(content);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="scrim" aria-label="بستن منو" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark">هـ</div>
          <div><div className="brand-name">همیار <span>AI</span></div><div className="brand-subtitle">دستیار هوشمند تو</div></div>
          <button className="icon-btn sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="بستن">×</button>
        </div>
        <button className="new-chat-btn" onClick={newChat}><span>＋</span> گفت‌وگوی جدید</button>
        <div className="history-heading">گفت‌وگوهای اخیر</div>
        <div className="history-list">
          {conversations.map((chat) => (
            <div className={`history-item ${chat.id === activeId ? 'selected' : ''}`} key={chat.id}>
              <button className="history-select" onClick={() => { setActiveId(chat.id); setSidebarOpen(false); }}>
                <span className="history-icon">◷</span><span className="history-title">{chat.title}</span>
              </button>
              <button className="delete-chat" title="حذف گفت‌وگو" onClick={() => deleteChat(chat.id)}>×</button>
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon">✦</div><div><strong>همیار همیشه کنارته</strong><p>برای شروع، پیام خودت را بنویس.</p></div></div>
          <div className="profile-row"><div className="avatar">م</div><div><strong>کاربر مهمان</strong><small>نسخه آزمایشی</small></div><span className="more">•••</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-btn menu-toggle" aria-label="باز کردن منو" onClick={() => setSidebarOpen(true)}>☰</button>
          <div className="topbar-title">فضای گفت‌وگو</div>
          <div className="model-pill"><span className="live-dot" /> هوش مصنوعی خودکار</div>
        </header>

        <section className="chat-area">
          {messages.length === 0 ? (
            <div className="welcome-block">
              <div className="welcome-orb"><div className="orb-inner">✦</div></div>
              <div className="eyebrow">به دنیای هوش مصنوعی خوش آمدی</div>
              <h1>سلام! من <span>همیار AI</span> هستم.</h1>
              <p className="welcome-description">هر چیزی توی ذهنته بپرس؛ از ایده‌پردازی و نوشتن گرفته تا یادگیری و برنامه‌نویسی. با هم جلو می‌ریم.</p>
              <div className="prompt-grid">
                {starterPrompts.map((prompt) => (
                  <button className="prompt-card" key={prompt.title} onClick={() => sendMessage(prompt.text)}>
                    <span className="prompt-icon">{prompt.icon}</span><strong>{prompt.title}</strong><span className="prompt-text">{prompt.text}</span><span className="prompt-arrow">←</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-wrap">
              {messages.map((message, index) => (
                <article className={`message-row ${message.role}`} key={`${activeId}-${index}`}>
                  <div className={`message-avatar ${message.role === 'assistant' ? 'assistant-avatar' : ''}`}>{message.role === 'assistant' ? 'هـ' : 'ش'}</div>
                  <div className="message-content"><div className="message-author">{message.role === 'assistant' ? 'همیار AI' : 'شما'}</div><div className="message-bubble">{message.content}</div></div>
                </article>
              ))}
              {loading && <article className="message-row assistant"><div className="message-avatar assistant-avatar">هـ</div><div className="message-content"><div className="message-author">همیار AI</div><div className="typing"><i/><i/><i/></div></div></article>}
              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <div className="composer-section">
          {notice && <div className="error-notice">{notice}</div>}
          <div className="composer">
            <textarea ref={textareaRef} rows="1" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="پیامت رو برای همیار بنویس..." aria-label="متن پیام" />
            <div className="composer-footer"><span className="composer-hint">Enter برای ارسال · Shift + Enter برای خط جدید</span><button className="send-btn" disabled={!input.trim() || loading} onClick={() => sendMessage()} aria-label="ارسال پیام">↑</button></div>
          </div>
          <div className="disclaimer">همیار AI ممکن است اشتباه کند؛ پاسخ‌های مهم را بررسی کن.</div>
        </div>
      </main>
    </div>
  );
}
