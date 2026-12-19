import { readJson, writeJson, SAVE_KEYS } from '../../../../core/storage';
import { ROOM_COUNT, type Level } from './jailLogic';

/** Only which room you have got to is kept: a room itself starts afresh. */
export const parseRoom = (raw: unknown): Level =>
  (Number.isInteger(raw) && (raw as number) >= 1 && (raw as number) <= ROOM_COUNT ? raw : 1) as Level;

export const readRoom = (): Level => parseRoom(readJson(SAVE_KEYS.jail));
export const saveRoom = (room: Level): void => writeJson(SAVE_KEYS.jail, room);
