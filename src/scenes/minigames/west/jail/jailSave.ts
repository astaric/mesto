import { readSave, writeSave } from '../../../../core/save';
import { ROOM_COUNT, type Level } from './jailLogic';

/** Only which room you have got to is kept: a room itself starts afresh. */
export const parseRoom = (raw: unknown): Level =>
  (Number.isInteger(raw) && (raw as number) >= 1 && (raw as number) <= ROOM_COUNT ? raw : 1) as Level;

export const readRoom = (): Level => parseRoom(readSave('jail'));
export const saveRoom = (room: Level): void => writeSave('jail', room);
