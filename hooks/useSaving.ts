import { useRef, useState } from 'react';

import { errorText, useTranslation } from './useTranslation';

/** For a Save button: a double tap saves once, and a problem becomes a text to show. */
export function useSaving() {
  const { t } = useTranslation();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return { saving, error, save };
}
