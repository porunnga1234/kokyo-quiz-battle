import { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  RotateCcw,
  LogOut,
  BookmarkPlus,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { getQuestionById } from '../../lib/quizUtils';
import { audioEngine } from '../../lib/audio';
import type { BattleWrongItem, RoomState } from '../../types/room';

interface BattleResultProps {
  room: RoomState;
  playerId: string;
  reviewList: string[];
  onAddToReviewList: (questionIds: string[]) => void;
  onRemoveFromReviewList: (questionId: string) => void;
  onStartSoloReview: () => void;
  onBackToLobby: () => Promise<void>;
  onLeave: () => Promise<void>;
}

export function BattleResult({
  room,
  playerId,
  reviewList,
  onAddToReviewList,
  onRemoveFromReviewList,
  onStartSoloReview,
  onBackToLobby,
  onLeave,
}: BattleResultProps) {
  const [filter, setFilter] = useState<'wrong' | 'all_missed'>('wrong');
  const [bulkSaved, setBulkSaved] = useState(false);

  const isHost = room.hostId === playerId;
  const reviewSet = useMemo(() => new Set(reviewList), [reviewList]);

  useEffect(() => {
    audioEngine.playFanfare();
  }, []);

  const rankings = useMemo(() => {
    return Object.values(room.players).sort((a, b) => {
      if (a.disqualified !== b.disqualified) return a.disqualified ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      return a.wrongCount - b.wrongCount;
    });
  }, [room.players]);

  // Extract questions the current player answered wrong or missed during this match
  const missedItems = useMemo<BattleWrongItem[]>(() => {
    const history = room.matchHistory ?? {};
    const entries = Object.entries(history).sort(
      ([a], [b]) => Number(a) - Number(b)
    );

    const items: BattleWrongItem[] = [];
    const seen = new Set<string>();

    for (const [, entry] of entries) {
      if (!entry?.questionId || seen.has(entry.questionId)) continue;
      const didWrong = Boolean(entry.wrongPlayerIds?.[playerId]);
      const didWin = entry.winnerPlayerId === playerId;

      if (didWrong) {
        seen.add(entry.questionId);
        items.push({ questionId: entry.questionId, reason: 'wrong' });
      } else if (!didWin) {
        seen.add(entry.questionId);
        items.push({ questionId: entry.questionId, reason: 'missed' });
      }
    }
    return items;
  }, [room.matchHistory, playerId]);

  const wrongOnlyItems = useMemo(
    () => missedItems.filter((item) => item.reason === 'wrong'),
    [missedItems]
  );

  // Default to showing all missed if player had 0 explicit wrong answers
  const effectiveFilter =
    filter === 'wrong' && wrongOnlyItems.length === 0 && missedItems.length > 0
      ? 'all_missed'
      : filter;

  const displayedItems =
    effectiveFilter === 'wrong' ? wrongOnlyItems : missedItems;

  const unregisteredIds = useMemo(
    () =>
      displayedItems
        .map((i) => i.questionId)
        .filter((id) => !reviewSet.has(id)),
    [displayedItems, reviewSet]
  );

  const handleBulkRegister = () => {
    if (unregisteredIds.length === 0) return;
    onAddToReviewList(unregisteredIds);
    setBulkSaved(true);
    window.setTimeout(() => setBulkSaved(false), 2500);
  };

  const winner = rankings[0];

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      {/* Winner Banner */}
      <section className="rounded-2xl bg-slate-900 p-6 text-center ring-1 ring-slate-800 sm:p-8">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
          <Trophy className="h-6 w-6" />
        </div>
        <div className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
          Match Finished
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-100 sm:text-3xl">
          {winner ? `${winner.name} の勝利！` : '対戦終了'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          出題数: {Object.keys(room.matchHistory ?? {}).length}問
        </p>

        {/* Rankings Table */}
        <div className="mt-6 space-y-2 text-left">
          {rankings.map((p, idx) => {
            const isMe = p.id === playerId;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-xl px-4 py-3 ring-1 ${
                  idx === 0
                    ? 'bg-amber-500/10 ring-amber-500/30'
                    : isMe
                      ? 'bg-cyan-500/10 ring-cyan-500/30'
                      : 'bg-slate-950/80 ring-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                      <span>{p.name}</span>
                      {isMe && (
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                          自分
                        </span>
                      )}
                      {p.disqualified && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                          失格
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      正解 {p.correctCount} / 誤答 {p.wrongCount}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-xl font-extrabold text-cyan-300">
                  {p.score}
                  <span className="ml-0.5 text-xs font-semibold text-slate-400">
                    pt
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Rematch & Leave buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isHost && (
            <button
              type="button"
              onClick={() => void onBackToLobby()}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ロビーに戻って再戦</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onLeave()}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-700"
          >
            <LogOut className="h-4 w-4" />
            <span>ルームを退出</span>
          </button>
        </div>
      </section>

      {/* Wrong / Missed Questions -> Solo Review List Registration */}
      <section className="space-y-4 rounded-2xl bg-slate-900 p-5 ring-1 ring-slate-800 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-0.5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
              <BookmarkPlus className="h-5 w-5 text-cyan-400" />
              <span>間違えた問題 → ソロ復習リスト登録</span>
            </h2>
            <p className="text-xs text-slate-400">
              対戦で取りこぼした問題をソロ復習リストに登録し、そのまま高速周回で定着させられます。
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
            <button
              type="button"
              onClick={() => setFilter('wrong')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                effectiveFilter === 'wrong'
                  ? 'bg-rose-500/20 text-rose-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              誤答のみ ({wrongOnlyItems.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('all_missed')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                effectiveFilter === 'all_missed'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              未解答も含む ({missedItems.length})
            </button>
          </div>
        </div>

        {displayedItems.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-slate-950/70 py-8 text-center ring-1 ring-slate-800">
            <Sparkles className="h-6 w-6 text-emerald-400" />
            <p className="text-sm font-semibold text-slate-200">
              この対戦での取りこぼしはありません！
            </p>
            <p className="text-xs text-slate-400">
              素晴らしい精度です。別の単元や文字パネル・記述入力にも挑戦しましょう。
            </p>
          </div>
        ) : (
          <>
            {/* Bulk Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-950 p-3.5 ring-1 ring-slate-800">
              <div className="text-xs text-slate-300">
                表示中の <span className="font-mono font-bold">{displayedItems.length}</span> 問中、
                <span className="font-mono font-bold text-cyan-300">
                  {unregisteredIds.length}
                </span>{' '}
                問が未登録です。
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={unregisteredIds.length === 0}
                  onClick={handleBulkRegister}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {bulkSaved || unregisteredIds.length === 0 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>すべて登録済み</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-4 w-4" />
                      <span>
                        すべてソロ復習リストに登録 ({unregisteredIds.length}問)
                      </span>
                    </>
                  )}
                </button>

                {reviewList.length > 0 && (
                  <button
                    type="button"
                    onClick={onStartSoloReview}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>復習リストでソロ学習を開始 ({reviewList.length}問)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Individual Question Cards */}
            <ul className="space-y-3">
              {displayedItems.map((item) => {
                const q = getQuestionById(item.questionId);
                if (!q) return null;
                const registered = reviewSet.has(q.id);

                return (
                  <li
                    key={q.id}
                    className="rounded-xl bg-slate-950/90 p-4 ring-1 ring-slate-800"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              item.reason === 'wrong'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {item.reason === 'wrong' ? (
                              <>
                                <XCircle className="h-3 w-3" />
                                誤答
                              </>
                            ) : (
                              '未解答 / 先取され'
                            )}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400">
                            {q.unit} (p.{q.page})
                          </span>
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-slate-200">
                          {q.question}
                        </p>
                        <div className="text-sm font-bold text-emerald-300">
                          正解: {q.answer}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {q.explanation}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          registered
                            ? onRemoveFromReviewList(q.id)
                            : onAddToReviewList([q.id])
                        }
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                          registered
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-rose-500/15 hover:text-rose-300 hover:ring-rose-500/30'
                            : 'bg-slate-800 text-slate-200 ring-1 ring-slate-700 hover:bg-cyan-500/20 hover:text-cyan-200 hover:ring-cyan-400/50'
                        }`}
                      >
                        {registered ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>登録済み</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            <span>復習リストに追加</span>
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
