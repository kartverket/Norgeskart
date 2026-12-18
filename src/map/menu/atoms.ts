import { atom } from 'jotai';

export const mapContextXPosAtom = atom<number>(0);
export const mapContextYPosAtom = atom<number>(0);
export const mapContextIsOpenAtom = atom<boolean>(false);
export const mapContextCoordinateAtom = atom<[number, number] | null>(null);
