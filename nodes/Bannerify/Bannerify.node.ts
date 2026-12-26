import type {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestOptions,
  ILoadOptionsFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  JsonObject,
} from "n8n-workflow"
import { NodeApiError, NodeConnectionTypes } from "n8n-workflow"
import { parseModifications } from "./modifications"
import { toTemplateOptions, type Template } from "./templates"
import { waitForVideo, type Video } from "./video"

type Operation = "createImage" | "createPdf" | "renderVideo" | "getVideo"

async function request<Answer>(
  context: IExecuteFunctions | ILoadOptionsFunctions,
  options: IHttpRequestOptions,
): Promise<Answer> {
  const { baseUrl } = await context.getCredentials("bannerifyApi")
  return (await context.helpers.httpRequestWithAuthentication.call(context, "bannerifyApi", {
    json: true,
    ...options,
    url: `${String(baseUrl).replace(/\/$/, "")}${options.url}`,
  })) as Answer
}

// n8n words an HTTP error by its status: the message of the API is in the description.
const apiMessage = ({ description, message }: Error & { description?: string }) =>
  description || message

export class Bannerify implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Bannerify",
    name: "bannerify",
    icon: { light: "file:bannerify.svg", dark: "file:bannerify.dark.svg" },
    group: ["output"],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: "Generate images, PDFs and videos from Bannerify templates",
    defaults: {
      name: "Bannerify",
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: "bannerifyApi",
        required: true,
      },
    ],
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        options: [
          {
            name: "Get Video",
            value: "getVideo",
            action: "Get a video",
            description: "Read a video by its ID: its status, and its MP4 URL once it is done",
          },
          {
            name: "Render Image",
            value: "createImage",
            action: "Render an image",
            description: "Generate an image URL",
          },
          {
            name: "Render PDF",
            value: "createPdf",
            action: "Render a PDF",
            description: "Generate a PDF URL",
          },
          {
            name: "Render Video",
            value: "renderVideo",
            action: "Render a video",
            description: "Render a video template as an MP4 and wait for its URL",
          },
        ],
        default: "createImage",
      },
      {
        displayName: "Template Name or ID",
        name: "templateId",
        type: "options",
        typeOptions: { loadOptionsMethod: "getTemplates" },
        default: "",
        required: true,
        displayOptions: { hide: { operation: ["getVideo"] } },
        description:
          'Render Video needs a video template. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
      },
      {
        displayName: "Video ID",
        name: "videoId",
        type: "string",
        default: "",
        required: true,
        displayOptions: { show: { operation: ["getVideo"] } },
        placeholder: "vid_xxx",
      },
      {
        displayName: "Format",
        name: "format",
        type: "options",
        displayOptions: { show: { operation: ["createImage"] } },
        options: [
          { name: "JPEG", value: "jpeg" },
          { name: "PNG", value: "png" },
          { name: "WebP", value: "webp" },
        ],
        default: "png",
        required: true,
      },
      {
        displayName: "Modifications JSON",
        name: "modifications",
        type: "json",
        default: "{}",
        required: true,
        displayOptions: { hide: { operation: ["getVideo"] } },
        description:
          'Object shorthand or array. Example: {"headline":"Hello","photo":{"src":"https://example.com/photo.png"}}.',
      },
    ],
  }

  methods = {
    loadOptions: {
      async getTemplates(this: ILoadOptionsFunctions) {
        return toTemplateOptions(await request<Template[]>(this, { url: "/v1/templates" }))
      },
    },
  }

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData()
    const returnData: INodeExecutionData[] = []
    const readVideo = (id: string) =>
      request<Video>(this, { url: `/v1/videos/${encodeURIComponent(id)}` })

    const run = async (itemIndex: number): Promise<IDataObject> => {
      const operation = this.getNodeParameter("operation", itemIndex) as Operation
      if (operation === "getVideo") {
        return await readVideo(this.getNodeParameter("videoId", itemIndex) as string)
      }

      const body: IDataObject = {
        templateId: this.getNodeParameter("templateId", itemIndex) as string,
        modifications: parseModifications(
          this.getNodeParameter("modifications", itemIndex, "{}"),
        ) as IDataObject[],
      }

      if (operation === "renderVideo") {
        // The render takes minutes: start it, then read it until it ends.
        const started = await request<Video>(this, {
          method: "POST",
          url: "/v1/templates/renderVideo",
          qs: { wait: "false" },
          body,
        })
        return await waitForVideo(readVideo, started)
      }

      if (operation === "createImage") {
        body.format = this.getNodeParameter("format", itemIndex, "png") as string
      }
      return await request<IDataObject>(this, {
        method: "POST",
        url: `/v1/templates/${operation === "createPdf" ? "createStoredPdf" : "createStoredImage"}`,
        body,
      })
    }

    for (let itemIndex = 0; itemIndex < items.length; itemIndex += 1) {
      try {
        returnData.push({ json: await run(itemIndex), pairedItem: { item: itemIndex } })
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: apiMessage(error as Error & { description?: string }) },
            pairedItem: { item: itemIndex },
          })
          continue
        }
        throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex })
      }
    }

    return [returnData]
  }
}
