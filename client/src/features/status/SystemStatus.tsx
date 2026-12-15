import { StatusPanel } from './StatusPanel';
import { useServerStatus } from './useServerStatus';

export function SystemStatus() {
  const { status, checkNow } = useServerStatus();
  return <StatusPanel status={status} onCheckNow={checkNow} />;
}
