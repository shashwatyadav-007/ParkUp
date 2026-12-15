import { SystemStatus } from '../features/status/SystemStatus';

export function App() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-brand text-3xl font-bold">ParkUp</h1>
        <p className="text-ink-muted mt-1">Parking slot reservation</p>
      </header>
      <SystemStatus />
    </main>
  );
}
