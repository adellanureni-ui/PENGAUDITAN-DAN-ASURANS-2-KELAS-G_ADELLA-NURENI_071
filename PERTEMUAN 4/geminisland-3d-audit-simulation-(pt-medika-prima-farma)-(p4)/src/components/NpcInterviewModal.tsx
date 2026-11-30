import { useState, useRef, useEffect } from 'react';
import { CheckCircle2, FileCheck2, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import {
  EVIDENCE_ARTIFACTS,
  NPC_INSIGHTS,
  NPCS,
  type EvidenceId,
  type NpcId,
  type NpcInsightId,
} from '../data/auditDataset';
import { soundEngine } from '../game/sound';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  mood?: string;
  hintZone?: string;
  presentedEvidence?: string;
  unlockedInsightLabel?: string;
}

interface NpcInterviewModalProps {
  npcId: NpcId;
  collectedEvidence: EvidenceId[];
  unlockedInsights: NpcInsightId[];
  messages: ChatMessage[];
  onAppendMessage: (npcId: NpcId, msg: ChatMessage) => void;
  onUnlockInsight: (id: NpcInsightId) => void;
  onClose: () => void;
}

export function NpcInterviewModal({
  npcId,
  collectedEvidence,
  unlockedInsights,
  messages,
  onAppendMessage,
  onUnlockInsight,
  onClose,
}: NpcInterviewModalProps) {
  const npc = NPCS.find((n) => n.id === npcId)!;
  const npcRelatedInsights = NPC_INSIGHTS.filter((i) => i.npcId === npcId);
  const [input, setInput] = useState('');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceId | ''>('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendQuestion = async (questionText: string, evidenceToShow?: EvidenceId) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    soundEngine.playUiClick();
    const evObj = evidenceToShow ? EVIDENCE_ARTIFACTS.find((e) => e.id === evidenceToShow) : undefined;

    const userMsg: ChatMessage = {
      role: 'user',
      text: trimmed,
      presentedEvidence: evObj?.shortLabel,
    };
    onAppendMessage(npcId, userMsg);
    setInput('');
    setSelectedEvidence('');
    setLoading(true);

    try {
      const res = await fetch('/api/npc/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcId,
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          collectedEvidence,
          presentedEvidenceId: evidenceToShow || undefined,
        }),
      });
      const data = await res.json();
      let unlockedLabel: string | undefined;
      if (data.unlockedInsight) {
        const meta = NPC_INSIGHTS.find((i) => i.id === data.unlockedInsight);
        if (meta && !unlockedInsights.includes(meta.id)) {
          onUnlockInsight(meta.id);
          soundEngine.playEvidenceFound();
          unlockedLabel = meta.label;
        }
      }

      onAppendMessage(npcId, {
        role: 'model',
        text: data.reply || 'Maaf, saya sedang memeriksa data tersebut.',
        mood: data.mood,
        hintZone: data.hintZone,
        unlockedInsightLabel: unlockedLabel,
      });
    } catch {
      onAppendMessage(npcId, {
        role: 'model',
        text: 'Koneksi ke simulator wawancara terganggu. Silakan coba tanyakan ulang.',
        mood: 'netral',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end p-4 md:p-6 bg-slate-950/60">
      <div className="w-full max-w-xl h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* NPC Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-slate-950 text-sm shrink-0"
                style={{ backgroundColor: npc.badgeColor }}
              >
                {npc.initials}
              </div>
              <div>
                <h2 className="text-base font-bold text-white">{npc.name}</h2>
                <p className="text-xs text-slate-400">{npc.role}</p>
                <p className="text-[11px] text-amber-300/90 mt-0.5">{npc.biasNote}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* NPC Insight Progress Chips */}
          <div className="flex flex-wrap gap-1.5">
            {npcRelatedInsights.map((ins) => {
              const done = unlockedInsights.includes(ins.id);
              return (
                <span
                  key={ins.id}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${
                    done
                      ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {done ? ins.label : 'Konfirmasi kunci belum terbuka'}
                </span>
              );
            })}
          </div>
        </div>

        {/* Chat History */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-900/90">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {m.presentedEvidence && (
                <span className="mb-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-[11px] text-emerald-300">
                  <FileCheck2 className="w-3 h-3" /> Menunjukkan Bukti: {m.presentedEvidence}
                </span>
              )}
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-slate-100'
                }`}
              >
                {m.role === 'model' && m.mood && (
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Sikap: {m.mood}
                  </div>
                )}
                <p>{m.text}</p>
                {m.unlockedInsightLabel && (
                  <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Konfirmasi Dicatat: {m.unlockedInsightLabel}
                  </div>
                )}
                {m.hintZone && (
                  <div className="mt-2 pt-2 border-t border-slate-700/80 text-xs text-sky-300 flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{m.hintZone}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-400 font-mono px-2">
              {npc.name} sedang menanggapi pertanyaan auditor...
            </div>
          )}
        </div>

        {/* Suggested Audit Questions + Quick Evidence Confrontation */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {npc.suggestedQuestions.map((q, i) => (
              <button
                key={i}
                disabled={loading}
                onClick={() => sendQuestion(q, selectedEvidence || undefined)}
                className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-50"
              >
                <MessageSquare className="w-3 h-3 inline mr-1 text-sky-400" />
                {q}
              </button>
            ))}
          </div>

          {collectedEvidence.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] text-emerald-400 font-medium">
                Konfrontasi dengan Bukti Fisik (klik untuk lampirkan):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {collectedEvidence.map((eid) => {
                  const ev = EVIDENCE_ARTIFACTS.find((item) => item.id === eid);
                  if (!ev) return null;
                  const active = selectedEvidence === eid;
                  return (
                    <button
                      key={eid}
                      type="button"
                      onClick={() => setSelectedEvidence(active ? '' : eid)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                          : 'bg-slate-900 text-emerald-300 border-emerald-800/70 hover:border-emerald-500'
                      }`}
                    >
                      <FileCheck2 className="w-3 h-3 inline mr-1" />
                      {ev.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input, selectedEvidence || undefined);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Tanyakan sesuatu ke ${npc.name}...`}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Kirim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
