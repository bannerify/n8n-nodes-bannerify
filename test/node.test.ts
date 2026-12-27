/* eslint-disable @n8n/community-nodes/no-restricted-imports, import-x/no-unresolved -- the tests run on Bun and are not published */
import { describe, expect, test } from "bun:test"
import type { IExecuteFunctions, IHttpRequestOptions } from "n8n-workflow"
import { BannerifyApi } from "../credentials/BannerifyApi.credentials"
import { Bannerify } from "../nodes/Bannerify/Bannerify.node"

const run = async (parameters: Record<string, unknown>, answers: unknown[]) => {
  const requests: IHttpRequestOptions[] = []
  const context = {
    getInputData: () => [{ json: {} }],
    getNodeParameter: (name: string, _index: number, fallback?: unknown) =>
      parameters[name] ?? fallback,
    getCredentials: async () => ({ baseUrl: "https://api.example.com/" }),
    getNode: () => ({ name: "Bannerify" }),
    continueOnFail: () => true,
    helpers: {
      httpRequestWithAuthentication: async (_credential: string, options: IHttpRequestOptions) => {
        requests.push(options)
        const answer = answers.shift()
        if (answer instanceof Error) throw answer
        return answer
      },
    },
  } as unknown as IExecuteFunctions
  const [output] = await new Bannerify().execute.call(context)
  return { requests, output: output.map((item) => item.json) }
}

const file = { url: "https://images.bannerify.co/files/a" }

describe("Bannerify node", () => {
  test("keeps the operation values of the published version", () => {
    const [operation] = new Bannerify().description.properties
    expect(operation.default).toBe("createImage")
    expect(operation.options?.map((option) => "value" in option && option.value).sort()).toEqual([
      "createImage",
      "createPdf",
      "getVideo",
      "renderVideo",
    ])
  })

  test("renders an image in the chosen format", async () => {
    const { requests, output } = await run(
      { operation: "createImage", templateId: "tpl_1", format: "webp", modifications: '{"a":"b"}' },
      [file],
    )
    expect(output).toEqual([file])
    expect(requests[0]).toMatchObject({
      method: "POST",
      url: "https://api.example.com/v1/templates/createStoredImage",
      body: { templateId: "tpl_1", format: "webp", modifications: [{ name: "a", value: "b" }] },
    })
  })

  test("renders a PDF without an image format", async () => {
    const { requests } = await run({ operation: "createPdf", templateId: "tpl_1" }, [file])
    expect(requests[0].url).toBe("https://api.example.com/v1/templates/createStoredPdf")
    expect(requests[0].body).toEqual({ templateId: "tpl_1", modifications: [] })
  })

  test("starts a video without waiting on the request", async () => {
    const done = { id: "vid_1", status: "done", ...file }
    const { requests, output } = await run({ operation: "renderVideo", templateId: "tpl_1" }, [
      done,
    ])
    expect(requests[0]).toMatchObject({
      url: "https://api.example.com/v1/templates/renderVideo",
      qs: { wait: "false" },
    })
    expect(output).toEqual([done])
  })

  test("reads a video", async () => {
    const video = { id: "vid_1", status: "rendering" }
    const { requests, output } = await run({ operation: "getVideo", videoId: "vid_1" }, [video])
    expect(requests[0].url).toBe("https://api.example.com/v1/videos/vid_1")
    expect(output).toEqual([video])
  })

  test("puts the error on the item when the node continues on failure", async () => {
    const { output } = await run({ operation: "createPdf", templateId: "tpl_1" }, [
      Object.assign(new Error("Bad request"), { description: "Invalid api key" }),
    ])
    expect(output).toEqual([{ error: "Invalid api key" }])
  })
})

describe("Bannerify API credential", () => {
  const credential = new BannerifyApi()
  const authenticate = credential.authenticate as (
    credentials: object,
    request: IHttpRequestOptions,
  ) => Promise<IHttpRequestOptions>

  test("sends the key in the body of a POST", async () => {
    const request = await authenticate(
      { apiKey: "key" },
      { method: "POST", url: "/", body: { templateId: "tpl_1" } },
    )
    expect(request.body).toEqual({ templateId: "tpl_1", apiKey: "key" })
    expect(request.qs).toBeUndefined()
  })

  test("sends the key in the query of a GET", async () => {
    const request = await authenticate({ apiKey: "key" }, { url: "/v1/info" })
    expect(request.qs).toEqual({ apiKey: "key" })
  })
})
