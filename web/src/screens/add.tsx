import { Button } from '@heroui/react/button';
import { Description } from '@heroui/react/description';
import { FieldError } from '@heroui/react/field-error';
import { Form } from '@heroui/react/form';
import { Input } from '@heroui/react/input';
import { Label } from '@heroui/react/label';
import { TextField } from '@heroui/react/textfield';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { PageTitle, Panel } from '../components/ui';
import { useI18n } from '../i18n';

const ROUTES = [
  { scheme: 'openid-credential-offer://', to: '/offer' },
  { scheme: 'openid4vp://', to: '/request' }
];

export function Component() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [invalid, setInvalid] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const uri = String(new FormData(event.currentTarget).get('uri')).trim();
    const match = ROUTES.find(({ scheme }) => uri.startsWith(scheme));
    if (match) navigate(`${match.to}?uri=${encodeURIComponent(uri)}`);
    else setInvalid(true);
  };

  return (
    <Panel task>
      <div className="space-y-6">
        <PageTitle>{t('addTitle')}</PageTitle>
        <p className="text-soft">{t('addBody')}</p>
        <Form className="space-y-6" onSubmit={submit}>
          <TextField isInvalid={invalid} name="uri" onChange={() => setInvalid(false)} validationBehavior="aria">
            <Label>{t('link')}</Label>
            <Input autoComplete="off" spellCheck={false} />
            {!invalid && <Description>{t('linkHint')}</Description>}
            <FieldError>{t('linkError')}</FieldError>
          </TextField>
          <Button className="px-6" type="submit">
            {t('continue')}
          </Button>
        </Form>
      </div>
    </Panel>
  );
}
