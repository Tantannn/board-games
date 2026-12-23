import type { ButtonHTMLAttributes } from 'react';

export type PressableProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>;

// Bare <button type="button"> for custom-skinned tiles (cards, stalls, tags). Looks come from className.
export const Pressable = (props: PressableProps) => <button type="button" {...props} />;
