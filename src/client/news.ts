import { useEffect, useRef, useState } from 'react'

import { NewsReader } from '../news.js'

/**
 * 2.146.0. Re-read on news (`NewsReader`, `src/news.ts`): hand it the print of the topics the page shows
 * (`newsStamp(context, { topics })`) and whether the page is on screen, and it calls `read` once per burst
 * when that print moved, never on a timer. The first print is taken as read: the page does its own first read.
 *
 *     useNews(newsStamp(host.context, { topics: [CONTENT_MESSAGES] }), host.visible, read)
 */
export function useNews(stamp: string, visible: boolean, read: () => void): void {
  const latest = useRef(read)
  latest.current = read
  const [reader] = useState(() => new NewsReader(() => latest.current()))
  useEffect(() => () => reader.stop(), [reader])
  useEffect(() => reader.saw(stamp, visible), [reader, stamp, visible])
}
