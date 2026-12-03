import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Play,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  checkAnswer,
  getAllUnits,
  getQuestionById,
  getQuestionsByUnits,
  shuffleArray,
} from '../../lib/quizUtils';
import { audioEngine } from '../../lib/audio';
import { AnswerInputArea } from '../AnswerInputArea';
import { ANSWER_FORMAT_LABELS, type AnswerFormat } from '../../types/room';
import type { Question } from '../../types/question';
import type { QuestionMastery } from '../../types/storage';

interface SoloStudyProps {
  initialMode?: 'review' | 'units';
  reviewList: string[];
  mastery: Record<string, QuestionMastery>;
  onAddToReviewList: (questionIds: string[]) => void;
  onRemoveFromReviewList: (questionId: string) => void;
  onClearReviewList: () => void;
  onRecordAnswer: (questionId: string, isCorrect: boolean) => void;
}

export function SoloStudy({
  initialMode = 'units',
  reviewList,
  mastery,
  onAddToReviewList,
  onRemoveFromReviewList,
  onClearReviewList,
  onRecordAnswer,
}: SoloStudyProps) {
  const [sourceMode, setSourceMode] = useState<'review' | 'units'>(initialMode);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [answerFormat, setAnswerFormat] = useState<AnswerFormat>('choice4');
  const [autoRemoveOnCorrect, setAutoRemoveOnCorrect] = useState(true);

  const [sessionQueue, setSessionQueue] = useState<Question[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lastResult, setLastResult] = useState<{
    isCorrect: boolean;
    submitted: string;
  } | null>(null);
  const [sessionScore, setSessionScore] = useState({ correct: 0, wrong: 0 });

  useEffect(() => {
    setSourceMode(initialMode);
    if (initialMode === 'review' && reviewList.length > 0) {
      const qs = reviewList
        .map((id) => getQuestionById(id))
        .filter((q): q is Question => Boolean(q));
      if (qs.length > 0) {
        setSessionQueue(shuffleArray(qs));
        setCurrentIndex(0);
        setLastResult(null);
        setSessionScore({ correct: 0, wrong: 0 });
      }
    }
  }, [initialMode]);

  const allUnits = useMemo(() => getAllUnits(), []);
  const reviewSet = useMemo(() => new Set(reviewList), [reviewList]);

  const reviewQuestions = useMemo(
    () =>
      reviewList
        .map((id) => getQuestionById(id))
        .filter((q): q is Question => Boolean(q)),
    [reviewList]
  );

  const unitQuestions = useMemo(
    () => getQuestionsByUnits(selectedUnits),
    [selectedUnits]
  );

  const activePool =
    sourceMode === 'review' ? reviewQuestions : unitQuestions;

  const startSession = () => {
    if (activePool.length === 0) return;
    setSessionQueue(shuffleArray(activePool));
    setCurrentIndex(0);
    setLastResult(null);
    setSessionScore({ correct: 0, wrong: 0 });
  };

  const currentQuestion =
    sessionQueue && currentIndex < sessionQueue.length
      ? sessionQueue[currentIndex]
      : null;

  const handleSubmit = useCallback(
    (submitted: string) => {
      if (!currentQuestion || lastResult) return;
      const isCorrect = checkAnswer(currentQuestion, submitted, answerFormat);
      onRecordAnswer(currentQuestion.id, isCorrect);

      if (isCorrect) {
        audioEngine.playCorrect();
        setSessionScore((s) => ({ ...s, correct: s.correct + 1 }));
        if (sourceMode === 'review' && autoRemoveOnCorrect) {
          onRemoveFromReviewList(currentQuestion.id);
        }
      } else {
        audioEngine.playWrong();
        setSessionScore((s) => ({ ...s, wrong: s.wrong + 1 }));
        onAddToReviewList([currentQuestion.id]);
      }

      setLastResult({ isCorrect, submitted });
    },
    [
      currentQuestion,
      lastResult,
      answerFormat,
      onRecordAnswer,
      sourceMode,
      autoRemoveOnCorrect,
      onRemoveFromReviewList,
      onAddToReviewList,
    ]
  );

  const handleNext = useCallback(() => {
    if (!sessionQueue) return;
    setLastResult(null);
    setCurrentIndex((i) => i + 1);
  }, [sessionQueue]);

  // Fast-tempo Enter / Space to advance, R to toggle review list
  useEffect(() => {
    if (!sessionQueue || !lastResult || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || e.repeat) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (reviewSet.has(currentQuestion.id)) {
          onRemoveFromReviewList(currentQuestion.id);
        } else {
          onAddToReviewList([currentQuestion.id]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    sessionQueue,
    lastResult,
    currentQuestion,
    handleNext,
    reviewSet,
    onRemoveFromReviewList,
    onAddToReviewList,
  ]);

  const toggleUnit = (name: string) => {
    setSelectedUnits((prev) =>
      prev.includes(name) ? prev.filter((u) => u !== name) : [...prev, name]
    );
  };

  // Active Study Session View
  if (sessionQueue) {
    if (!currentQuestion) {
      return (
        <div className="animate-fade-slide-up mx-auto max-w-2xl space-y-5 rounded-2xl bg-slate-900 p-6 text-center ring-1 ring-slate-800 sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-100">
            ソロ学習セット完了！
          </h2>
          <div className="flex items-center justify-center gap-6 font-mono text-sm">
            <span className="text-emerald-300">
              正解: <strong>{sessionScore.correct}</strong>
            </span>
            <span className="text-rose-300">
              不正解: <strong>{sessionScore.wrong}</strong>
            </span>
          </div>
          <p className="text-xs text-slate-400">
            不正解の問題は自動的にソロ復習リストへ登録されました。
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSessionQueue(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>設定に戻る</span>
            </button>
          </div>
        </div>
      );
    }

    const isInReview = reviewSet.has(currentQuestion.id);

    return (
      <div className="animate-fade-slide-up mx-auto max-w-3xl space-y-4">
        {/* Progress bar */}
        <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-xs ring-1 ring-slate-800">
          <div className="flex items-center gap-2">
            <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono font-bold text-cyan-300">
              {currentIndex + 1} / {sessionQueue.length}
            </span>
            <span className="font-semibold text-slate-300">
              {sourceMode === 'review' ? 'ソロ復習リスト' : '単元高速周回'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSessionQueue(null)}
            className="text-slate-400 hover:text-slate-200"
          >
            終了する
          </button>
        </div>

        {/* Question Card */}
        <section className="space-y-5 rounded-2xl bg-slate-900 p-5 ring-1 ring-slate-800 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="rounded-md bg-slate-950 px-2.5 py-1 font-medium text-slate-300 ring-1 ring-slate-800">
              {currentQuestion.unit} (p.{currentQuestion.page})
            </span>
            <button
              type="button"
              onClick={() =>
                isInReview
                  ? onRemoveFromReviewList(currentQuestion.id)
                  : onAddToReviewList([currentQuestion.id])
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isInReview
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {isInReview ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>復習リスト登録済</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>復習リストに追加</span>
                </>
              )}
            </button>
          </div>

          <p className="text-lg leading-relaxed font-semibold text-slate-100 sm:text-xl">
            {currentQuestion.question}
          </p>

          {!lastResult ? (
            <AnswerInputArea
              question={currentQuestion}
              format={answerFormat}
              seed={`solo-${currentQuestion.id}-${currentIndex}`}
              onSubmit={handleSubmit}
            />
          ) : (
            <div className="animate-feedback-pop space-y-4 border-t border-slate-800 pt-4">
              <div
                className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ring-1 ${
                  lastResult.isCorrect
                    ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-200 ring-rose-500/30'
                }`}
              >
                {lastResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span>正解！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-400" />
                    <span>
                      不正解（あなたの解答: {lastResult.submitted}）— 復習リストに追加しました
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-950 p-4 ring-1 ring-slate-800">
                <div className="text-xs text-slate-400">正解</div>
                <div className="text-lg font-extrabold text-emerald-300">
                  {currentQuestion.answer}
                </div>
                <p className="pt-1 text-sm leading-relaxed text-slate-300">
                  {currentQuestion.explanation}
                </p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-400 active:scale-[0.98]"
              >
                <span>次の問題へ（Enter / Space）</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Solo Setup & Review List Overview
  const masteredCount = Object.values(mastery).filter(
    (m) => m.correct >= 2 && m.correct > m.wrong
  ).length;

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-cyan-400 uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            <span>High-Tempo Solo Practice</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 sm:text-3xl">
            ソロ高速学習 & 復習リスト
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 ring-1 ring-slate-800">
            復習リスト: <strong className="font-mono text-amber-300">{reviewList.length}</strong> 問
          </span>
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 ring-1 ring-slate-800">
            定着済み: <strong className="font-mono text-emerald-300">{masteredCount}</strong> 問
          </span>
        </div>
      </section>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setSourceMode('review')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'review'
              ? 'bg-amber-500/15 text-amber-100 ring-2 ring-amber-400'
              : 'bg-slate-900 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <BookmarkCheck className="h-4 w-4 text-amber-400" />
              <span>ソロ復習リスト</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">
              オンライン対戦・ソロで間違えた問題
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-amber-300">
            {reviewList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSourceMode('units')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'units'
              ? 'bg-cyan-500/15 text-cyan-100 ring-2 ring-cyan-400'
              : 'bg-slate-900 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <Zap className="h-4 w-4 text-cyan-400" />
              <span>単元別 高速周回</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">
              全{ALL_QUESTIONS.length}問から単元を選んで集中学習
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-cyan-300">
            {unitQuestions.length}
          </span>
        </button>
      </div>

      {/* Format + Start Card */}
      <section className="space-y-5 rounded-2xl bg-slate-900 p-5 ring-1 ring-slate-800">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300">解答形式</label>
          <div className="grid grid-cols-3 gap-2">
            {(['choice4', 'panel', 'text'] as AnswerFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setAnswerFormat(fmt)}
                className={`rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
                  answerFormat === fmt
                    ? 'bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400'
                    : 'bg-slate-950 text-slate-400 ring-1 ring-slate-800 hover:bg-slate-800'
                }`}
              >
                {ANSWER_FORMAT_LABELS[fmt]}
              </button>
            ))}
          </div>
        </div>

        {sourceMode === 'review' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={autoRemoveOnCorrect}
                  onChange={(e) => setAutoRemoveOnCorrect(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-cyan-500"
                />
                <span>正解した問題を復習リストから自動で外す</span>
              </label>
              {reviewList.length > 0 && (
                <button
                  type="button"
                  onClick={onClearReviewList}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>リストを空にする</span>
                </button>
              )}
            </div>

            {reviewQuestions.length === 0 ? (
              <div className="rounded-xl bg-slate-950 p-6 text-center text-xs text-slate-400 ring-1 ring-slate-800">
                復習リストはまだ空です。オンライン早押し対戦の終了画面やソロ学習で間違えた問題を登録すると、ここに表示されます。
              </div>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {reviewQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-950 px-3 py-2 text-xs ring-1 ring-slate-800"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-emerald-300">{q.answer}</span>
                      <span className="ml-2 text-slate-400">{q.question}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFromReviewList(q.id)}
                      className="shrink-0 text-slate-500 hover:text-rose-400"
                      aria-label="復習リストから削除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                単元フィルター（未選択＝全単元）
              </span>
              {selectedUnits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUnits([])}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  選択解除
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allUnits.map((u) => {
                const active = selectedUnits.includes(u.name);
                return (
                  <button
                    key={u.name}
                    type="button"
                    onClick={() => toggleUnit(u.name)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-400'
                        : 'bg-slate-950 text-slate-400 ring-1 ring-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    {u.name} ({u.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={activePool.length === 0}
          onClick={startSession}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {sourceMode === 'review'
              ? `復習リストを開始する（${reviewQuestions.length}問）`
              : `ソロ学習を開始する（${unitQuestions.length}問）`}
          </span>
        </button>
      </section>
    </div>
  );
}
