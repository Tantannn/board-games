import { t } from '../../messages';

export const chatLabels = () => ({
  title: t('chatTitle'), channel: { match: t('chatMatch'), global: t('chatGlobal') },
  open: t('chatOpen'), close: t('chatClose'), send: t('chatSend'),
  placeholder: t('chatPlaceholder'), empty: t('chatEmpty'), unread: (n: number) => t('chatUnread', { n }),
  fallbackName: (sender: string) => t('emoteFrom', { n: Number(sender) + 1 }),
});
