import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const MENU = [
  { path: '/owarai', emoji: '🏆', title: 'お笑い採点', description: '賞レースをみんなで採点' },
  { path: '/predictions', emoji: '🔮', title: '正解は一年後クイズ', description: '今年の出来事を予想して、1年かけて答え合わせ' },
];

export default function MenuPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <div className="min-h-dvh w-full px-4 py-6 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-3xl">{user.avatar_emoji}</span>
        <div>
          <div className="font-bold text-lg">{user.name}</div>
          <button onClick={logout} className="text-text-secondary text-xs hover:text-white">
            ログアウト
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {MENU.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center gap-4 p-6 rounded-2xl bg-bg-card border border-white/10 hover:border-gold/40 hover:bg-bg-card-hover active:scale-[0.98] transition-all text-left"
          >
            <span className="text-5xl">{item.emoji}</span>
            <span className="min-w-0">
              <span className="block text-lg font-bold">{item.title}</span>
              <span className="block text-sm text-text-secondary mt-1">{item.description}</span>
            </span>
          </button>
        ))}
      </div>

      <p className="mt-10 text-center text-xs text-text-secondary/60">v{__APP_VERSION__}</p>
    </div>
  );
}
