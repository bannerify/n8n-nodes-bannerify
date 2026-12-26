import type {
  IAuthenticate,
  ICredentialDataDecryptedObject,
  ICredentialTestRequest,
  ICredentialType,
  IDataObject,
  IHttpRequestOptions,
  Icon,
  INodeProperties,
} from "n8n-workflow"

export class BannerifyApi implements ICredentialType {
  name = "bannerifyApi"

  displayName = "Bannerify API"

  icon: Icon = {
    light: "file:../nodes/Bannerify/bannerify.svg",
    dark: "file:../nodes/Bannerify/bannerify.dark.svg",
  }

  documentationUrl = "https://bannerify.co/docs/integrations/n8n"

  properties: INodeProperties[] = [
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      required: true,
      description: "Project API key from Bannerify Dashboard > API Keys",
    },
    {
      displayName: "API Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://api.bannerify.co",
      required: true,
    },
  ]

  // The API reads the key from the query of a GET and from the body of a POST.
  authenticate: IAuthenticate = async (
    credentials: ICredentialDataDecryptedObject,
    request: IHttpRequestOptions,
  ) => {
    const { apiKey } = credentials
    if (request.method === "POST") {
      return { ...request, body: { ...(request.body as IDataObject), apiKey } }
    }
    return { ...request, qs: { ...request.qs, apiKey } }
  }

  test: ICredentialTestRequest = {
    request: { baseURL: "={{$credentials.baseUrl}}", url: "/v1/info" },
  }
}
