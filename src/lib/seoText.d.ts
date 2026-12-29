import type { PartFigure } from './partsData'

export const INDEX_TITLE: string
export const POPULAR_PARTS: [fig: string, ref: string, es: string, en: string][]
export function searchName(f: PartFigure): string
export function figPageTitle(f: PartFigure): string
export function figIntro(f: PartFigure, es: boolean): string
export function indexAbout(figures: number, parts: string, es: boolean): { title: string; text: string; popular: string }
