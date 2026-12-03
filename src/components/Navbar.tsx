import {
  Zap,
  BookOpen,
  Volume2,
  VolumeX,
  Settings,
  BookmarkCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';

export type AppTab = 'online' | 'solo';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  reviewCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  inActiveMatch: boolean;
}

export function Navbar({
  activeTab,
  onSelectTab,
  reviewCount,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
  inActiveMatch,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <Zap className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-slate-100">
              公共クイズアリーナ
            </span>
            <span className="hidden text-[11px] text-slate-400 sm:block">
              高校「公共」早押し対戦 & 高速学習
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 ring-1 ring-slate-800">
          <button
            type="button"
            disabled={inActiveMatch}
            onClick={() => onSelectTab('online')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'online'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>オンライン対戦</span>
          </button>

          <button
            type="button"
            disabled={inActiveMatch}
            onClick={() => onSelectTab('solo')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'solo'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>ソロ学習</span>
            {reviewCount > 0 && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === 'solo'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
                title="ソロ復習リスト登録数"
              >
                <BookmarkCheck className="h-2.5 w-2.5" />
                {reviewCount}
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-1.5">
          <span
            className={`hidden items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium md:inline-flex ${
              isFirebaseConfigured
                ? 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20'
                : 'bg-slate-800/80 text-slate-400 ring-1 ring-slate-700/80'
            }`}
            title={
              isFirebaseConfigured
                ? 'Firebase Realtime Database 接続準備完了'
                : 'Firebase未設定（フォールバック案内・模擬対戦モード）'
            }
          >
            {isFirebaseConfigured ? (
              <>
                <Wifi className="h-3 w-3" />
                <span>RTDB接続可</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                <span>ローカルモード</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-slate-300 ring-1 ring-slate-800 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label={soundEnabled ? '効果音をオフにする' : '効果音をオンにする'}
            title={soundEnabled ? '効果音 ON' : '効果音 OFF'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-slate-300 ring-1 ring-slate-800 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="設定とデータ引き継ぎ"
            title="設定・データ引き継ぎ"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
