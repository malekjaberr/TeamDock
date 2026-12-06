export default function App() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6">
      <h1 className="font-display text-6xl font-bold">
        Team<span className="text-brand-500">Dock</span>
      </h1>
      <p className="text-fg-muted">Identity check</p>
      <div className="flex gap-3">
        <span className="size-10 rounded-lg bg-ink-900 border border-ink-700" />
        <span className="size-10 rounded-lg bg-brand-500" />
        <span className="size-10 rounded-lg bg-accent-500" />
      </div>
      <button className="rounded-xl bg-brand-500 px-6 py-3 font-semibold transition hover:bg-brand-400">
        Get started
      </button>
    </main>
  );
}