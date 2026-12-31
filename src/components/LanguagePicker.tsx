import { LANGUAGES } from '@/i18n';
import { useApp } from '@/hooks/app';
import { Chip, Wrap } from './ui';

/** Her dil kendi adıyla: yanlış dilde kalan kullanıcı da kendi dilini bulabilir. */
export function LanguagePicker() {
  const app = useApp();
  return (
    <Wrap>
      {LANGUAGES.map((l) => <Chip key={l.id} label={l.name} on={app.lang === l.id} onPress={() => void app.changeLanguage(l.id)} />)}
    </Wrap>
  );
}
