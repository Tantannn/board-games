import { describe, expect, it } from 'vitest';
import { hideMoveLog, type GameSocketServer } from '../hideMoveLog';

const connect = (): { sent: unknown[][]; emit: (event: string, ...args: unknown[]) => unknown } => {
  const sent: unknown[][] = [];
  const socket = { emit: (...message: unknown[]) => sent.push(message) as unknown };
  const io: GameSocketServer = { of: () => ({ use: (middleware) => middleware(socket, () => undefined) }) };
  hideMoveLog(io, ['false-light']);
  return { sent, emit: (event, ...args) => socket.emit(event, ...args) };
};

const log = [{ action: { payload: { type: 'act', args: null, playerID: '2' } } }];

describe('hideMoveLog', () => {
  it('never sends who moved', () => {
    const { sent, emit } = connect();
    emit('update', 'ROOM', { G: 1 }, log);
    emit('patch', 'ROOM', 3, 4, [], log);
    emit('sync', 'ROOM', { state: { G: 1 }, log });
    expect(sent).toEqual([
      ['update', 'ROOM', { G: 1 }, []],
      ['patch', 'ROOM', 3, 4, [], []],
      ['sync', 'ROOM', { state: { G: 1 }, log: [] }],
    ]);
  });

  it('leaves other messages alone', () => {
    const { sent, emit } = connect();
    emit('chat', 'ROOM', { payload: 'hi' });
    expect(sent).toEqual([['chat', 'ROOM', { payload: 'hi' }]]);
  });
});
