import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/** A tiny local site for tests, so nothing touches the network. */
export function startSite(routes: Record<string, { type?: string; body: string; status?: number }>): Promise<{ origin: string; server: Server }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const route = routes[req.url ?? "/"];
      if (!route) {
        res.writeHead(404, { "content-type": "text/plain" }).end("not found");
        return;
      }
      res.writeHead(route.status ?? 200, { "content-type": route.type ?? "text/html" }).end(route.body);
    });
    server.listen(0, "127.0.0.1", () => resolve({ origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, server }));
  });
}

export const GOOD_PAGE = `<!doctype html><html lang="en"><head>
<title>Acme Plumbing, drains cleared in Singapore</title>
<meta name="description" content="Acme Plumbing clears blocked drains and fixes leaks across Singapore, with same day visits and fixed prices quoted before work starts.">
<link rel="canonical" href="https://acme.example/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Acme Plumbing"><meta property="og:description" content="Drains and leaks"><meta property="og:image" content="https://acme.example/og.jpg"><meta property="og:url" content="https://acme.example/">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"Acme","address":"1 Main Street"}</script>
</head><body><h1>Drains cleared today</h1><h2>Services</h2><img src="a.jpg" alt="A van"><a href="/services">Services</a></body></html>`;
