import { create } from 'zustand'

// The eyepiece frames the part of the sky actually visible between its controls.
// A longer clue, larger text or a rotated device can all change these two edges.
export const useLensField = create<{ top: number; bottom: number; separated: boolean }>(() => ({ top: 0, bottom: 0, separated: false }))
