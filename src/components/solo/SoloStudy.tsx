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

  if (sessionQueue) {
    if (!currentQuestion) {
      return (
        <div className="animate-fade-slide-up mx-auto max-w-2xl space-y-5 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200/80 sm:p-8 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            ソロ学習セット完了！
          </h2>
          <div className="flex items-center justify-center gap-6 font-mono text-sm">
            <span className="text-emerald-700 dark:text-emerald-300">
              正解: <strong>{sessionScore.correct}</strong>
            </span>
            <span className="text-rose-700 dark:text-rose-300">
              不正解: <strong>{sessionScore.wrong}</strong>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            不正解の問題は自動的にソロ復習リストへ登録されました。
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSessionQueue(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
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
        <div className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-xs shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex items-center gap-2">
            <span className="rounded bg-sky-50 px-2 py-0.5 font-mono font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-0">
              {currentIndex + 1} / {sessionQueue.length}
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {sourceMode === 'review' ? 'ソロ復習リスト' : '単元高速周回'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSessionQueue(null)}
            className="font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            終了する
          </button>
        </div>

        <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 sm:p-7 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800">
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
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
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

          <p className="text-lg leading-relaxed font-semibold text-slate-900 sm:text-xl dark:text-slate-100">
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
            <div className="animate-feedback-pop space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div
                className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ring-1 ${
                  lastResult.isCorrect
                    ? 'bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30'
                    : 'bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30'
                }`}
              >
                {lastResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span>正解！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    <span>
                      不正解（あなたの解答: {lastResult.submitted}）— 復習リストに追加しました
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">正解</div>
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                  {currentQuestion.answer}
                </div>
                <p className="pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {currentQuestion.explanation}
                </p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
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

  const masteredCount = Object.values(mastery).filter(
    (m) => m.correct >= 2 && m.correct > m.wrong
  ).length;

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-cyan-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>High-Tempo Solo Practice</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            ソロ高速学習 & 復習リスト
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="rounded-lg bg-white px-3 py-1.5 shadow-xs ring-1 ring-slate-200 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
            復習リスト: <strong className="font-mono text-amber-600 dark:text-amber-300">{reviewList.length}</strong> 問
          </span>
          <span className="rounded-lg bg-white px-3 py-1.5 shadow-xs ring-1 ring-slate-200 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
            定着済み: <strong className="font-mono text-emerald-600 dark:text-emerald-300">{masteredCount}</strong> 問
          </span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setSourceMode('review')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'review'
              ? 'bg-amber-50 text-amber-950 shadow-sm ring-2 ring-amber-400 dark:bg-amber-500/15 dark:text-amber-100 dark:shadow-none'
              : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:ring-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <BookmarkCheck className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span>ソロ復習リスト</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">
              オンライン対戦・ソロで間違えた問題
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-amber-600 dark:text-amber-300">
            {reviewList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSourceMode('units')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'units'
              ? 'bg-sky-50 text-sky-950 shadow-sm ring-2 ring-sky-500 dark:bg-cyan-500/15 dark:text-cyan-100 dark:shadow-none dark:ring-cyan-400'
              : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:ring-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <Zap className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span>単元別 高速周回</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">
              全{ALL_QUESTIONS.length}問から単元を選んで集中学習
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-sky-600 dark:text-cyan-300">
            {unitQuestions.length}
          </span>
        </button>
      </div>

      <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">解答形式</label>
          <div className="grid grid-cols-3 gap-2">
            {(['choice4', 'panel', 'text'] as AnswerFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setAnswerFormat(fmt)}
                className={`rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
                  answerFormat === fmt
                    ? 'bg-sky-50 text-sky-700 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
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
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={autoRemoveOnCorrect}
                  onChange={(e) => setAutoRemoveOnCorrect(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 bg-white accent-sky-600 dark:border-slate-700 dark:bg-slate-950 dark:accent-cyan-500"
                />
                <span>正解した問題を復習リストから自動で外す</span>
              </label>
              {reviewList.length > 0 && (
                <button
                  type="button"
                  onClick={onClearReviewList}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>リストを空にする</span>
                </button>
              )}
            </div>

            {reviewQuestions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800">
                復習リストはまだ空です。オンライン早押し対戦の終了画面やソロ学習で間違えた問題を登録すると、ここに表示されます。
              </div>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {reviewQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">{q.answer}</span>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">{q.question}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFromReviewList(q.id)}
                      className="shrink-0 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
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
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                単元フィルター（未選択＝全単元）
              </span>
              {selectedUnits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUnits([])}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-cyan-400 dark:hover:text-cyan-300"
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
                        ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-400 dark:bg-indigo-500/25 dark:text-indigo-200 dark:ring-indigo-400'
                        : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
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
