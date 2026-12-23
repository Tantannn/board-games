import { useContext } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { ExitContext } from './exitContext';

export const ExitButton = () => {
  const exit = useContext(ExitContext);

  return exit && <ConfirmDialog {...exit} />;
};
