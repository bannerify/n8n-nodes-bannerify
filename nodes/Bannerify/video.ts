import { sleep as pause } from "n8n-workflow"

export type Video = {
  id: string
  status: "queued" | "rendering" | "done" | "failed"
  url?: string
  error?: string
}

/** How often the node reads a video that renders, and how long it waits for it. */
export const VIDEO_POLL_MS = 5000
export const VIDEO_TIMEOUT_MS = 15 * 60 * 1000

/**
 * Reads the video `id` until it is done or failed. Throws when it fails, or when it still renders
 * after `timeoutMs`.
 */
export const waitForVideo = async (
  readVideo: (id: string) => Promise<Video>,
  start: Video,
  options: { pollMs?: number; timeoutMs?: number; sleep?: (ms: number) => Promise<unknown> } = {},
): Promise<Video> => {
  const pollMs = options.pollMs ?? VIDEO_POLL_MS
  const timeoutMs = options.timeoutMs ?? VIDEO_TIMEOUT_MS
  const sleep = options.sleep ?? pause

  let video = start
  for (let waited = 0; video.status !== "done" && video.status !== "failed"; waited += pollMs) {
    if (waited >= timeoutMs) {
      throw new Error(
        `The video ${video.id} still renders after ${timeoutMs / 60_000} minutes. Read it later with Get Video.`,
      )
    }
    await sleep(pollMs)
    video = await readVideo(video.id)
  }
  if (video.status === "failed") throw new Error(video.error ?? `The video ${video.id} failed.`)
  return video
}
