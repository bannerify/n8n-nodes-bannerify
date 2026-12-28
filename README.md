# n8n-nodes-bannerify

The [n8n](https://n8n.io) community node of [Bannerify](https://bannerify.co): render images, PDFs and videos from your Bannerify templates in a workflow.

## Install

In n8n, open **Settings > Community nodes**, click **Install** and enter `n8n-nodes-bannerify`. n8n describes the steps in [Install community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Create a project API key in the Bannerify dashboard under **API Keys** ([how](https://bannerify.co/docs/api-reference/authentication)).
2. In n8n, add a **Bannerify API** credential and paste the key. Leave **API Base URL** as `https://api.bannerify.co`.

## Operations

| Operation           | Output                                  | Fields                               |
| ------------------- | --------------------------------------- | ------------------------------------ |
| Render Image        | `url` of a PNG, JPEG or WebP file       | Template, Format, Modifications JSON |
| Render PDF          | `url` of a PDF file                     | Template, Modifications JSON         |
| Render Video        | `id`, `status` and `url` of an MP4 file | Template, Modifications JSON         |
| Get Video           | `id`, `status` and, once done, `url`    | Video ID                             |

**Template** lists the templates of the workspace that owns the key. Render Video needs a video template.

Render Video starts the video, then reads it every 5 seconds until it is done, for up to 15 minutes. If it still renders then, the node fails with the video ID: read it later with Get Video.

Each image or PDF counts as one generation. Each second of a video counts as one, and as two at 60 fps.

## Modifications JSON

Use an object whose keys are layer names. A plain value sets the main field of the layer, such as the text of a text layer or the URL of an image. An object sets several fields:

```json
{
  "headline": "{{ $json.title }}",
  "photo": "{{ $json.imageUrl }}",
  "badge": { "text": "New", "style": { "color": "#ff5733" } }
}
```

Or the array of the API:

```json
[
  { "name": "headline", "text": "Summer sale" },
  { "name": "photo", "src": "https://example.com/photo.png" }
]
```

## Example workflow: a video for each new product

1. Add the trigger of your product source, for example **Webhook**.
2. Add **Bannerify**, choose **Render Video**, choose a video template and map the product name and photo in **Modifications JSON**.
3. Send `{{ $json.url }}` to the next node, for example **Send Email**.

## Resources

- [Documentation](https://bannerify.co/docs/integrations/n8n)
- [API reference](https://bannerify.co/docs/api-reference/overview)
- Support: an@bannerify.co

## Development

```bash
bun install
bun run typecheck
bun run test
bun run build
bun run lint
```

A push to `main` with a new version in `package.json` publishes it to npm from GitHub Actions, with provenance.

## License

[MIT](LICENSE.md)
