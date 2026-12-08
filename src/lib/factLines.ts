/** 下調べの文（「・」や「- 」で始まる箇条書き）を、1項目ずつに分ける。空の行は捨てる */
export function factLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[・•\-*]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
}
