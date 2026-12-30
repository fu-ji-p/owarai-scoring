import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { demoDb } from '../lib/demoData';
import { predictionDb, usePredictions, type PredictionStatus } from '../lib/predictions';
import PredictionInput from '../components/predictions/PredictionInput';
import PredictionReveal from '../components/predictions/PredictionReveal';
import PredictionRanking from '../components/predictions/PredictionRanking';

const statusConfig: Record<PredictionStatus, { label: string; color: string }> = {
  input: { label: '予想を入力中', color: 'bg-gold/20 text-gold' },
  open: { label: '答え合わせ中', color: 'bg-red-500/20 text-red-400' },
  closed: { label: '終了', color: 'bg-white/10 text-text-secondary' },
};

// 管理者が切り替えられる状態
const statusActions: Record<PredictionStatus, { to: PredictionStatus; label: string; confirm: string }[]> = {
  input: [
    {
      to: 'open',
      label: '🔒 締め切って全員の予想を公開',
      confirm: '予想を締め切って、全員の予想を公開しますか？',
    },
  ],
  open: [
    { to: 'closed', label: '🏁 答え合わせを終了', confirm: 'この年の答え合わせを終了しますか？' },
    { to: 'input', label: '↩ 入力に戻す', confirm: '予想の入力に戻しますか？ 付けた ⭕❌ は残ります。' },
  ],
  closed: [{ to: 'open', label: '↩ 答え合わせに戻す', confirm: '答え合わせ中に戻しますか？' }],
};

export default function PredictionPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { year: yearParam } = useParams<{ year: string }>();
  const { loaded, error, years, answers } = usePredictions();
  const [tab, setTab] = useState<'reveal' | 'ranking'>('reveal');
  const [actionError, setActionError] = useState('');

  if (!user) return null;

  const users = demoDb.getUsers();
  const current = years.find((y) => y.year === Number(yearParam)) ?? years[0] ?? null;
  const yearAnswers = current ? answers.filter((a) => a.year === current.year) : [];

  // 12月は来年の分も作れるようにする（お正月にすぐ入力を始められる）
  const now = new Date();
  const creatableYears = (now.getMonth() === 11 ? [now.getFullYear(), now.getFullYear() + 1] : [now.getFullYear()])
    .filter((y) => !years.some((x) => x.year === y));

  const runAction = async (action: Promise<boolean>) => {
    setActionError('');
    const ok = await action;
    if (!ok) setActionError('保存できませんでした。通信を確認して、もう一度お試しください');
    return ok;
  };

  const handleCreate = async (year: number) => {
    if (await runAction(predictionDb.createYear(year))) navigate(`/predictions/${year}`, { replace: true });
  };

  // まだ何もないときは画面の上、始まったあとは管理者メニューに置く
  const createButtons = user.is_admin && creatableYears.length > 0 && (
    <div className="flex gap-2">
      {creatableYears.map((y) => (
        <button
          key={y}
          onClick={() => handleCreate(y)}
          className="flex-1 p-3 rounded-xl border-2 border-dashed border-gold/40 text-gold text-sm hover:bg-gold/10"
        >
          ＋ {y}年を始める
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-dvh w-full px-4 py-6 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate('/')} className="text-text-secondary hover:text-white">
          ← メニュー
        </button>
        <span className="text-sm text-text-secondary">{user.avatar_emoji} {user.name}</span>
      </div>

      <h1 className="text-xl font-bold text-center mb-4">🔮 正解は一年後クイズ</h1>

      {!loaded && <p className="text-center py-12 text-text-secondary">読み込み中...</p>}

      {error === 'not-ready' && (
        <p className="p-4 rounded-xl bg-bg-card border border-white/10 text-sm text-text-secondary">
          まだ準備中です。データベースの設定が終わると使えるようになります。
        </p>
      )}
      {error === 'network' && (
        <div role="alert" className="p-4 mb-4 rounded-xl bg-danger/15 border border-danger/40 text-sm">
          データを読み込めませんでした。
          <button onClick={() => predictionDb.reload()} className="ml-2 underline">再読み込み</button>
        </div>
      )}
      {actionError && (
        <p role="alert" className="p-4 mb-4 rounded-xl bg-danger/15 border border-danger/40 text-sm">{actionError}</p>
      )}

      {loaded && !error && (
        <>
          {years.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2 mb-4">
              {years.map((y) => (
                <button
                  key={y.year}
                  onClick={() => navigate(`/predictions/${y.year}`, { replace: true })}
                  aria-pressed={y.year === current?.year}
                  className={`px-4 py-2 shrink-0 rounded-full text-sm font-bold ${
                    y.year === current?.year
                      ? 'bg-gold text-black'
                      : 'bg-bg-card text-text-secondary border border-white/10'
                  }`}
                >
                  {y.year}年
                </button>
              ))}
            </div>
          )}

          {!current && createButtons}
          {!current && (
            <p className="text-center py-12 text-text-secondary">
              {user.is_admin ? '上のボタンから始めましょう！' : 'まだ始まっていません'}
            </p>
          )}
        </>
      )}

      {current && error !== 'not-ready' && (
        <>
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-lg font-bold">{current.year}年</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${statusConfig[current.status].color}`}>
              {statusConfig[current.status].label}
            </span>
          </div>

          {current.status === 'input' ? (
            <>
              <div className="p-4 mb-4 rounded-2xl bg-bg-card/60 border border-white/10">
                <div className="grid grid-cols-6 gap-1 text-center">
                  {users.map((u) => (
                    <div key={u.id}>
                      <div className="text-xl">{u.avatar_emoji}</div>
                      <div className="text-xs">{u.name}</div>
                      <div className="text-xs text-text-secondary tabular-nums">
                        {yearAnswers.filter((a) => a.user_id === u.id).length}件
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-center text-text-secondary">
                  ほかの人の予想は、締め切ったあとに見られます
                </p>
              </div>
              <PredictionInput
                key={current.year}
                year={current.year}
                userId={user.id}
                answers={yearAnswers.filter((a) => a.user_id === user.id)}
              />
            </>
          ) : (
            <>
              <div className="flex gap-2 mb-4">
                {([['reveal', '📝 みんなの予想'], ['ranking', '👑 ランキング']] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    aria-pressed={tab === key}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold ${
                      tab === key ? 'bg-gold text-black' : 'bg-bg-card text-text-secondary border border-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {tab === 'reveal' ? (
                <PredictionReveal
                  key={current.year}
                  year={current.year}
                  userId={user.id}
                  users={users}
                  answers={yearAnswers}
                  canJudge={current.status === 'open'}
                />
              ) : (
                <PredictionRanking year={current.year} users={users} answers={yearAnswers} />
              )}
            </>
          )}

          {user.is_admin && (
            <div className="mt-8 pt-4 border-t border-white/10 space-y-2">
              <div className="text-xs text-text-secondary">管理者メニュー</div>
              {statusActions[current.status].map((action) => (
                <button
                  key={action.to}
                  onClick={() => {
                    if (window.confirm(action.confirm)) runAction(predictionDb.updateStatus(current.year, action.to));
                  }}
                  className="w-full py-3 rounded-xl text-sm border border-white/10 text-text-secondary hover:text-gold hover:border-gold/30"
                >
                  {action.label}
                </button>
              ))}
              {createButtons}
            </div>
          )}
        </>
      )}
    </div>
  );
}
