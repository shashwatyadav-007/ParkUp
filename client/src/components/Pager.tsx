import { useLanguage } from '../i18n/language';
import { Button } from './Button';

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

/** Shows nothing while everything fits on one page. */
export function Pager({ page, pageSize, total, onChange }: PagerProps) {
  const { m } = useLanguage();
  if (total <= pageSize) return null;
  return (
    <nav aria-label={m.common.pages} className="flex items-center gap-3">
      <Button
        look="secondary"
        disabled={page === 1}
        onClick={() => {
          onChange(page - 1);
        }}
      >
        {m.common.previous}
      </Button>
      <span>{m.common.page(page)}</span>
      <Button
        look="secondary"
        disabled={page * pageSize >= total}
        onClick={() => {
          onChange(page + 1);
        }}
      >
        {m.common.next}
      </Button>
    </nav>
  );
}
