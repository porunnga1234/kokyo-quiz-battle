import { useState } from 'react';
import {
  Zap,
  Users,
  Plus,
  LogIn,
  User,
  ShieldCheck,
  Bot,
  AlertCircle,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import { FirebaseFallbackBanner } from './FirebaseFallbackBanner';

interface OnlineHubProps {
  nickname: string;
  onChangeNickname: (name: string) => void;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
  onCreateRoom: (nickname: string) => Promise<void>;
  onJoinRoom: (code: string, nickname: string) => Promise<void>;
  onStartDemoBattle: (nickname: string) => void;
  onGoToSolo: () => void;
}

export function OnlineHub({
  nickname,
  onChangeNickname,
  loading,
  error,
  onClearError,
  onCreateRoom,
  onJoinRoom,
  onStartDemoBattle,
  onGoToSolo,
}: OnlineHubProps) {
  const [joinCode, setJoinCode] = useState('');
  const effectiveName = nickname.trim() || 'ゲストプレイヤー';

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-cyan-400">
          <Zap className="h-3.5 w-3.5" />
          <span>Realtime Buzzer Battle</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
          オンライン早押し対戦
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          ルームを作成して6桁のコードを友人に共有するか、コードを入力してリアルタイム早押し対戦に参加できます。同時押しは{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-sky-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-cyan-300 dark:ring-slate-800">
            runTransaction
          </code>{' '}
          で厳密に排他制御されます。
        </p>
      </section>

      {/* Safe Fallback Banner when Firebase .env is unconfigured */}
      {!isFirebaseConfigured && (
        <FirebaseFallbackBanner
          onStartDemoBattle={() => onStartDemoBattle(effectiveName)}
          onGoToSolo={onGoToSolo}
        />
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs font-semibold text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100"
          >
            閉じる
          </button>
        </div>
      )}

      {/* Nickname Card */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <label
          htmlFor="player-nickname"
          className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          <User className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <span>プレイヤー名（ニックネーム）</span>
        </label>
        <input
          id="player-nickname"
          type="text"
          maxLength={16}
          value={nickname}
          onChange={(e) => onChangeNickname(e.target.value)}
          placeholder="例: タロウ（未入力時はゲストプレイヤー）"
          className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-cyan-400"
        />
      </section>

      {/* Create / Join Room Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Create Room */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-400 dark:ring-cyan-500/25">
              <Plus className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ルームを作成する
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              ホストとして部屋を立て、解答形式・単元・勝敗ルール・文字送り速度・お手つき・エンドレスチャンスを自由に設定できます。
            </p>
          </div>

          <button
            type="button"
            disabled={loading || !isFirebaseConfigured}
            onClick={() => void onCreateRoom(effectiveName)}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            <Plus className="h-4 w-4" />
            <span>
              {!isFirebaseConfigured
                ? 'Firebase設定後に作成可能'
                : loading
                  ? '作成中...'
                  : '新しいルームを作成'}
            </span>
          </button>
        </section>

        {/* Join Room */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ルームに参加する
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              ホストから共有された6桁のルームコードを入力して対戦ロビーに入室します。
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim() && isFirebaseConfigured && !loading) {
                void onJoinRoom(joinCode, effectiveName);
              }
            }}
            className="mt-6 space-y-3"
          >
            <input
              type="text"
              maxLength={8}
              value={joinCode}
              disabled={!isFirebaseConfigured || loading}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ルームコード（例: K8P4M2）"
              className="w-full rounded-xl bg-slate-50 px-4 py-3 font-mono text-base font-bold tracking-widest text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-600 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured || joinCode.trim().length < 4}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? '接続中...' : 'ルームに入室'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Practice CPU simulation footer bar */}
      {isFirebaseConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900/70 dark:shadow-none dark:ring-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>1人で早押しルールや部屋設定を試したい場合はCPU模擬対戦も利用できます。</span>
          </div>
          <button
            type="button"
            onClick={() => onStartDemoBattle(effectiveName)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
          >
            <Bot className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            <span>CPU模擬対戦を開く</span>
          </button>
        </div>
      )}
    </div>
  );
}
