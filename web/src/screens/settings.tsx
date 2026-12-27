import { Label } from '@heroui/react/label';
import { Radio } from '@heroui/react/radio';
import { RadioGroup } from '@heroui/react/radio-group';
import { useState } from 'react';
import { Panel, ScreenTop } from '../components/ui';
import { LOCALES, useI18n, type Language } from '../i18n';
import { savedTheme, setTheme, type Theme } from '../theme';

function Choice<T extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <RadioGroup onChange={(next) => onChange(next as T)} value={value}>
      <Label className="text-(length:--sovio-text-title) font-medium">{label}</Label>
      {options.map((option) => (
        <Radio key={option.value} value={option.value}>
          <Radio.Content className="min-h-11 text-(length:--sovio-text-body)">
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <span lang={option.lang}>{option.label}</span>
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}

export function Component() {
  const { t, language, setLanguage } = useI18n();
  const [theme, chooseTheme] = useState<Theme>(savedTheme);
  return (
    <>
      <ScreenTop title={t('settingsTitle')} />
      <Panel>
        <div className="grid gap-10 sm:grid-cols-2">
          <Choice<Language>
            label={t('language')}
            onChange={setLanguage}
            options={[
              { value: 'en', label: 'English', lang: LOCALES.en },
              { value: 'hi', label: 'हिन्दी', lang: LOCALES.hi },
              { value: 'ta', label: 'தமிழ்', lang: LOCALES.ta }
            ]}
            value={language}
          />
          <Choice<Theme>
            label={t('theme')}
            onChange={(next) => {
              chooseTheme(next);
              setTheme(next);
            }}
            options={[
              { value: 'system', label: t('system') },
              { value: 'light', label: t('light') },
              { value: 'dark', label: t('dark') }
            ]}
            value={theme}
          />
        </div>
      </Panel>
    </>
  );
}
