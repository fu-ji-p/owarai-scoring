interface ScoredEntry {
  id: string;
  name: string;
  score: number;
}

interface ScoreComparisonProps {
  title: string;
  entries: ScoredEntry[]; // 採点済みの出場者
  current?: ScoredEntry; // 採点中の出場者（スライダーで動かしている途中の点数）
  highlightName?: string; // 一覧の中で目印を付ける出場者（採点中の組の別ラウンドの点数など）
}

// 採点済みの点数を高い順に並べて見せる。current を渡すとその中に採点中の組も並ぶ
export default function ScoreComparison({
  title,
  entries,
  current,
  highlightName,
}: ScoreComparisonProps) {
  if (entries.length === 0) return null;

  const rows = [
    ...entries.map((e) => ({ ...e, isCurrent: false })),
    ...(current ? [{ ...current, isCurrent: true }] : []),
  ].sort((a, b) => b.score - a.score || Number(b.isCurrent) - Number(a.isCurrent));

  // 同点は同じ順位にする
  const ranks = rows.map((r) => rows.findIndex((x) => x.score === r.score) + 1);

  return (
    <div className="w-full max-w-md mx-auto mt-4 rounded-2xl bg-bg-card/60 border border-white/10 p-4">
      <div className="flex items-baseline justify-between mb-2">
        <h3 className="text-sm font-bold">{title}</h3>
        <span className="text-xs text-text-secondary">点数の高い順</span>
      </div>
      <ol className="space-y-1">
        {rows.map((r, i) => {
          const marked = r.isCurrent || (!!highlightName && r.name === highlightName);
          return (
            <li
              key={r.id}
              className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                marked ? 'bg-gold/15 border border-gold/60' : ''
              }`}
            >
              <span className="w-6 text-right text-text-secondary tabular-nums">{ranks[i]}</span>
              <span className={`flex-1 truncate ${marked ? 'font-bold text-gold' : ''}`}>
                {r.name}
                {marked && (
                  <span className="ml-1 text-xs font-normal">
                    {r.isCurrent ? '（採点中）' : '（この組）'}
                  </span>
                )}
              </span>
              <span className={`font-bold tabular-nums ${marked ? 'text-gold' : ''}`}>
                {r.score}
                <span className="text-xs text-text-secondary ml-0.5">点</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
