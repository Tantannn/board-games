import { createT } from '@/lib';
import { cardMessages } from './cards';
import { cardVi } from './cards.vi';
import { en } from './en';
import { vi } from './vi';
import { rulesMessages } from './rules';
import { vi as rulesVi } from './rules/vi';

export const t = createT({ ...cardMessages, ...rulesMessages, ...en }, { vi: { ...cardVi, ...rulesVi, ...vi } });
