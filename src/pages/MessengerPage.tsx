import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import type { MessengerChannel } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Badge } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { cn, formatRelativeTime } from '../utils/format';

const CHANNELS: Array<MessengerChannel | 'ALL'> = [
  'ALL',
  'Support',
  'Clinical',
  'Pharmacy',
  'Partner',
  'Internal',
];

export const MessengerPage: React.FC = () => {
  const threads = useAppStore((s) => s.messageThreads);
  const markThreadRead = useAppStore((s) => s.markThreadRead);
  const sendThreadMessage = useAppStore((s) => s.sendThreadMessage);
  const can = useAppStore((s) => s.can);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 200);
  const [channel, setChannel] = useState<string>('ALL');
  const [activeId, setActiveId] = useState<string | null>(threads[0]?.id ?? null);
  const [draft, setDraft] = useState('');

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return [...threads]
      .filter((t) => (channel === 'ALL' ? true : t.channel === channel))
      .filter((t) => {
        if (!q) return true;
        return (
          t.subject.toLowerCase().includes(q) ||
          t.participants.some((p) => p.toLowerCase().includes(q)) ||
          (t.relatedEntity ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }, [threads, debounced, channel]);

  const active = threads.find((t) => t.id === activeId) ?? filtered[0] ?? null;

  useEffect(() => {
    if (active && active.unread > 0) {
      markThreadRead(active.id);
    }
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeId && !filtered.some((t) => t.id === activeId)) {
      setActiveId(filtered[0]?.id ?? null);
    }
  }, [filtered, activeId]);

  const unreadTotal = threads.reduce((sum, t) => sum + t.unread, 0);

  const send = () => {
    if (!active || !can('messenger', 'create')) return;
    sendThreadMessage(active.id, draft);
    setDraft('');
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Messenger
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Internal threads across support, clinical, pharmacy, and partners.
          </p>
        </div>
        {unreadTotal > 0 && (
          <Badge variant="gold">{unreadTotal} unread</Badge>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden h-[min(720px,calc(100vh-220px))] flex flex-col lg:flex-row">
        {/* Thread list */}
        <div className="lg:w-[340px] xl:w-[380px] border-b lg:border-b-0 lg:border-r border-[var(--border)] flex flex-col min-h-0">
          <div className="p-3 space-y-2 border-b border-[var(--border)] shrink-0">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search threads..."
              className="w-full"
            />
            <Select
              size="sm"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              aria-label="Filter by channel"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All channels' : c}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--muted)]">No threads match.</div>
            ) : (
              filtered.map((t) => {
                const selected = active?.id === t.id;
                const preview = t.messages[t.messages.length - 1]?.body ?? '';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveId(t.id)}
                    className={cn(
                      'w-full text-left px-4 py-3 border-b border-[var(--border)] transition-colors cursor-pointer',
                      selected ? 'bg-[var(--elevated)]' : 'hover:bg-[var(--elevated)]/60'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-sm truncate',
                              t.unread > 0 ? 'font-semibold text-[var(--text)]' : 'font-medium text-[var(--text)]'
                            )}
                          >
                            {t.subject}
                          </span>
                          {t.unread > 0 && (
                            <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[var(--accent)] text-white tabular-nums">
                              {t.unread}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--muted)] line-clamp-1">{preview}</p>
                      </div>
                      <span className="text-[10px] text-[var(--muted)] whitespace-nowrap shrink-0">
                        {formatRelativeTime(t.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Badge variant="neutral">{t.channel}</Badge>
                      {t.relatedEntity && (
                        <span className="text-[10px] font-mono text-[var(--muted)]">{t.relatedEntity}</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {!active ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-[var(--muted)]">
              <MessageSquare className="w-10 h-10 mb-3 opacity-40" />
              <p className="text-sm">Select a thread to read and reply.</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-[var(--border)] shrink-0">
                <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">
                  {active.subject}
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {active.participants.join(' · ')}
                  {active.relatedEntity ? ` · ${active.relatedEntity}` : ''}
                </p>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {active.messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'max-w-[85%] rounded-xl px-3.5 py-2.5 border',
                      m.isMine
                        ? 'ml-auto bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border-[color-mix(in_srgb,var(--accent)_25%,transparent)]'
                        : 'bg-[var(--elevated)] border-[var(--border)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span className="text-xs font-semibold text-[var(--text)]">
                        {m.sender}
                        <span className="font-normal text-[var(--muted)]"> · {m.senderRole}</span>
                      </span>
                      <span className="text-[10px] text-[var(--muted)] whitespace-nowrap">
                        {formatRelativeTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-wrap">
                      {m.body}
                    </p>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t border-[var(--border)] shrink-0">
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    disabled={!can('messenger', 'create')}
                    placeholder="Write a reply… (Enter to send)"
                    rows={2}
                    className="field-control !h-auto py-2.5 flex-1 resize-none"
                  />
                  <Button
                    variant="primary"
                    leftIcon={<Send className="w-4 h-4" />}
                    onClick={send}
                    disabled={!draft.trim() || !can('messenger', 'create')}
                  >
                    Send
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PageTransition>
  );
};
