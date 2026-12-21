interface ScoredEntry {
  id: string;
  name: string;
  score: number;
}

interface ScoreComparisonProps {
  currentId: string;
  currentName: string;
  currentScore: number; // スライダーで動かしている途中の点数
  others: ScoredEntry[]; // 同じラウンドで採点済みの他の出場者
}

// 採点中の出場者を、これまでに付けた点数の中に並べて見せる
export default function ScoreComparison({
  currentId,
  currentName,
  currentScore,
  others,
}: ScoreComparisonProps) {
  if (others.length === 0) return null;

  const rows = [
    ...others.map((o) => ({ ...o, isCurrent: false })),
    { id: currentId, name: currentName, score: currentScore, isCurrent: true },
  ].sort((a, b) => b.score - a.score || Number(b.isCurrent) - Number(a.isCurrent));

  // 同点は同じ順位にする
  const ranks = rows.map((r) => rows.findIndex((x) => x.score === r.score) + 1);

  return (
    <div className="w-full max-w-md mx-auto mt-4 rounded-2xl bg-bg-card/60 border border-white/10 p-4">
      <div className="flex items-baseline justify-between mb-2">
        <h3 className="text-sm font-bold">これまでの採点</h3>
        <span className="text-xs text-text-secondary">点数の高い順</span>
      </div>
      <ol className="space-y-1">
        {rows.map((r, i) => (
          <li
            key={r.id}
            className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm transition-colors ${
              r.isCurrent ? 'bg-gold/15 border border-gold/60' : ''
            }`}
          >
            <span className="w-6 text-right text-text-secondary tabular-nums">{ranks[i]}</span>
            <span className={`flex-1 truncate ${r.isCurrent ? 'font-bold text-gold' : ''}`}>
              {r.name}
              {r.isCurrent && <span className="ml-1 text-xs font-normal">（採点中）</span>}
            </span>
            <span className={`font-bold tabular-nums ${r.isCurrent ? 'text-gold' : ''}`}>
              {r.score}
              <span className="text-xs text-text-secondary ml-0.5">点</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
