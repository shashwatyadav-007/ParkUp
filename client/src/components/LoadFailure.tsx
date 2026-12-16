import type { ApiError } from '../services/api';
import { useLanguage } from '../i18n/language';
import { Button } from './Button';
import { Notice } from './Notice';

export function LoadFailure({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const { m, errorText } = useLanguage();
  return (
    <div className="flex flex-col items-start gap-3">
      <Notice tone="error">{errorText(error)}</Notice>
      <Button look="secondary" onClick={onRetry}>
        {m.common.tryAgain}
      </Button>
    </div>
  );
}
