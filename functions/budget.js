// Stops the reader when it has used its money for the month. Amounts are in millionths of a dollar.
export const MONTHLY = 5_000_000
/** Set aside before each reading: the longest answer, and a usual picture or recording. */
export const MOST = 130_000

// Google's price per token from January 1, 2027. The price before that is lower, so the stop comes early, never late.
const ASKED = 1.5
const ANSWERED = 7.5

/** What one reading cost. */
export const cost = (use) => Math.ceil(((use?.promptTokenCount ?? 0) + (use?.toolUsePromptTokenCount ?? 0)) * ASKED + ((use?.candidatesTokenCount ?? 0) + (use?.thoughtsTokenCount ?? 0)) * ANSWERED)

/** The money used this month is kept in readerUse/{month}. The app itself cannot read or change it. */
export function budget(db, now = () => new Date()) {
  const page = () => db.doc(`readerUse/${now().toISOString().slice(0, 7)}`)
  const used = (snap) => snap.get('used') ?? 0
  return {
    left: async () => used(await page().get()) + MOST <= MONTHLY,
    /** Sets the money aside. Gives back a way to write the real cost, or nothing when the month is used up. */
    take: async () => {
      const ref = page()
      const ok = await db.runTransaction(async (t) => {
        const before = used(await t.get(ref))
        if (before + MOST > MONTHLY) return false
        t.set(ref, { used: before + MOST })
        return true
      })
      if (!ok) return
      return (real) => db.runTransaction(async (t) => { t.set(ref, { used: Math.max(0, used(await t.get(ref)) - MOST + real) }) })
    },
  }
}
