/* eslint-disable @n8n/community-nodes/no-restricted-imports, import-x/no-unresolved -- the tests run on Bun and are not published */
import { describe, expect, test } from "bun:test"
import { parseModifications } from "../nodes/Bannerify/modifications"
import { toTemplateOptions } from "../nodes/Bannerify/templates"
import { waitForVideo, type Video } from "../nodes/Bannerify/video"

describe("parseModifications", () => {
  test("empty string returns empty array", () => {
    expect(parseModifications("")).toEqual([])
  })

  test("whitespace-only string returns empty array", () => {
    expect(parseModifications("   ")).toEqual([])
  })

  test("object shorthand gives each value to the main field of the layer", () => {
    expect(parseModifications('{"headline":"Hello","price":"29"}')).toEqual([
      { name: "headline", value: "Hello" },
      { name: "price", value: "29" },
    ])
  })

  test("object input keeps the type of each value", () => {
    expect(parseModifications({ headline: "Hello", price: 29 })).toEqual([
      { name: "headline", value: "Hello" },
      { name: "price", value: 29 },
    ])
  })

  test("array format passes through as-is", () => {
    const input = '[{"name":"headline","text":"Hello"}]'
    expect(parseModifications(input)).toEqual([{ name: "headline", text: "Hello" }])
  })

  test("nested object values preserve sub-fields", () => {
    expect(parseModifications('{"photo":{"src":"https://example.com/img.png"}}')).toEqual([
      { name: "photo", src: "https://example.com/img.png" },
    ])
  })

  test("a null value stays null, which the API reads as empty", () => {
    expect(parseModifications('{"key":null}')).toEqual([{ name: "key", value: null }])
  })
})

const noSleep = async () => {}

describe("waitForVideo", () => {
  test("reads the video until it is done", async () => {
    const answers: Video[] = [
      { id: "vid_1", status: "rendering" },
      { id: "vid_1", status: "done", url: "https://images.bannerify.co/files/a.mp4" },
    ]
    const video = await waitForVideo(
      async () => answers.shift()!,
      { id: "vid_1", status: "queued" },
      { sleep: noSleep },
    )
    expect(video).toEqual({
      id: "vid_1",
      status: "done",
      url: "https://images.bannerify.co/files/a.mp4",
    })
  })

  test("throws the error of a failed video", async () => {
    const failed = waitForVideo(
      async () => ({ id: "vid_1", status: "failed", error: "No clip." }),
      { id: "vid_1", status: "queued" },
      { sleep: noSleep },
    )
    await expect(failed).rejects.toThrow("No clip.")
  })

  test("stops waiting after the time limit", async () => {
    const slow = waitForVideo(
      async () => ({ id: "vid_1", status: "rendering" }),
      { id: "vid_1", status: "queued" },
      { sleep: noSleep, pollMs: 5000, timeoutMs: 15_000 },
    )
    await expect(slow).rejects.toThrow("still renders")
  })
})

describe("toTemplateOptions", () => {
  test("names a template by its name, or its id without one", () => {
    expect(
      toTemplateOptions([
        { id: "tpl_1", name: "Sale" },
        { id: "tpl_2", name: "" },
      ]),
    ).toEqual([
      { name: "Sale", value: "tpl_1" },
      { name: "tpl_2", value: "tpl_2" },
    ])
  })
})
