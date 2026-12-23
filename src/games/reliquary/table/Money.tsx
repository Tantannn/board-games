import { sovereignSprite } from '../assets';
import { t } from '../messages';

export const Money = ({ n }: { readonly n: number }) => (
  <span className="rq-money">{n}<img className="rq-sov" src={sovereignSprite()} alt={t('sovereigns')} /></span>
);
