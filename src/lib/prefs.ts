import { useSyncExternalStore } from 'react'
import type { NegotiationStyle } from '../api/items'

/**
 * この端末だけの設定（機能設定・環境設定）。保存できない環境（プライベートブラウズなど）でも既定値で動く。
 * アカウントに結び付く設定（メール通知など）はサーバーに保存する。
 */
export type Prefs = {
  /** 出品・探しものの「交渉の進め方」で、はじめに選ばれているもの */
  defaultStyle: NegotiationStyle
  /** 出品の画面で、型番ラベルの撮影をすすめる文を出す */
  labelHint: boolean
  /** キャラクターなどの動き。auto は端末の「動きを減らす」設定に従う */
  motion: 'auto' | 'reduce'
  /** 文字の大きさ */
  textSize: 'normal' | 'large'
  /** 画面の言語。変えたら画面を読み直す（texts/index.ts が起動時に読む） */
  lang: 'ja' | 'en'
}

const KEY = 'wanted.prefs'
const DEFAULTS: Prefs = { defaultStyle: 'balanced', labelHint: true, motion: 'auto', textSize: 'normal', lang: 'ja' }

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let current = load()
const listeners = new Set<() => void>()

/** 画面全体に効く設定を <html> の属性に映す（index.css が読む） */
export function applyPrefs(p: Prefs = current) {
  const root = document.documentElement
  root.dataset.motion = p.motion
  root.dataset.text = p.textSize
  root.lang = p.lang
}

export function setPrefs(change: Partial<Prefs>) {
  current = { ...current, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // 保存できなくても、この画面を開いている間は効く
  }
  applyPrefs()
  listeners.forEach((l) => l())
}

export function getPrefs(): Prefs {
  return current
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
