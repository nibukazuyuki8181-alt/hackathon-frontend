/** 文言の形。日本語（ja.ts）を元に、文字列の中身だけを自由にしたもの。ほかの言語はこの形に合わせて書く */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly unknown[]
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : T extends object
        ? { readonly [K in keyof T]: Widen<T[K]> }
        : T

export type Lang = 'ja' | 'en'
