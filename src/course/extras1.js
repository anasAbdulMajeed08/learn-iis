export default [
  {
    lesson: 3,
    title: 'HTTP/1.1, HTTP/2 & HTTP/3',
    lead: 'Follow two visits to the same HTTPS address and explain why the browser can report different HTTP versions.',
    sections: [
      {
        title: 'Negotiate over TCP',
        body: 'HTTP/1.1 can reuse a TCP connection for multiple requests, with responses delivered in order. Browsers often open several connections to fetch assets in parallel. HTTP/2 interleaves frames from multiple streams on one TCP connection, so a small response can progress alongside a large download. IIS supports HTTP/2 over TLS. During the TLS handshake, Application-Layer Protocol Negotiation (ALPN) lets the browser and server agree on a supported protocol. HTTP/1.1 remains a possible outcome.'
      },
      {
        title: 'Watch a connection switch to QUIC',
        body: 'HTTP/3 runs over QUIC using UDP and TLS 1.3. QUIC streams can make progress independently when a packet for one stream goes missing. On IIS, check for Windows Server 2022 or Windows 11 or later, an HTTPS binding and HTTP/3 enabled in HTTP.sys. Client support and a working UDP path also matter. In browser developer tools, show the Protocol column and look for an Alt-Svc response header advertising h3. A later request may use the advertised service.'
      }
    ],
    challenge: 'The first document loads over h2. A later request shows h3, but the ASP.NET Core application behind IIS reports HTTP/1.1. Can all three observations be correct?',
    explanation: 'Yes. The browser can learn about HTTP/3 from an earlier HTTP/2 response and open a QUIC connection for later requests. With out-of-process ASP.NET Core hosting, IIS forwards the request to Kestrel over a separate HTTP/1.1 connection. Each measurement describes a particular request and connection.',
    reference: ['HTTP/3 support and discovery on IIS', 'https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/http3']
  },
  {
    lesson: 2,
    title: 'FTP, FTPS & SFTP',
    lead: 'Identify the file transfer service a publishing team actually needs and the connections it must protect.',
    sections: [
      {
        title: 'Match the service to the client',
        body: 'The optional FTP Server role services let IIS host file transfers independently of normal website requests. FTPS adds TLS to FTP. With explicit FTPS, a client connects to the FTP service and negotiates TLS before sending credentials. SFTP uses the SSH protocol and requires a compatible SSH service, such as OpenSSH on Windows. When a publishing client asks for an SSH host key, confirm which protocol the team selected before investigating IIS certificate settings.'
      },
      {
        title: 'Inspect both FTP channels',
        body: 'FTP carries commands and replies on a control connection. Directory listings and file contents travel on separate data connections. The IIS FTP SSL Settings feature has distinct policies for those channels. For confidential transfers, verify that both require TLS and the client validates the expected server certificate. Compare the approved client’s session log with the server’s FTP log, omitting credentials and sensitive filenames. A successful login demonstrates only part of the exchange.'
      }
    ],
    challenge: 'An FTPS client signs in over TLS but stalls when listing a folder. A colleague proposes switching the same connection profile to SFTP. What should the team verify first?',
    explanation: 'The control channel worked. Check whether the separate data connection was established and protected as required, then inspect the folder’s listing permissions and transfer logs. A switch to SFTP would require a compatible SSH endpoint. Keep the existing protection requirements in place during diagnosis.',
    reference: ['IIS FTP control and data channel policies', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/ftpserver/security/ssl']
  },
  {
    lesson: 1,
    title: 'WebDAV Authoring',
    lead: 'Explain how a document can be readable in a browser and still be unavailable for editing.',
    sections: [
      {
        title: 'Recognize an editing session',
        body: 'Web Distributed Authoring and Versioning (WebDAV) extends HTTP with operations that let a compatible client manage remote resources. A browser might retrieve a document with GET. An editor can request properties with PROPFIND, use LOCK to coordinate updates when locking is supported and send revised content with PUT. In a lab log, group requests by path, time and client. The method and response for each operation reveal which part of the editing session succeeded.'
      },
      {
        title: 'Separate viewing from publishing',
        body: 'IIS keeps WebDAV authoring rules separate from ordinary HTTP authorization rules. Authoring rules can specify users or groups, content types and permissions such as Read and Write. At the intended site, inspect whether WebDAV authoring is enabled. Review the rules at the relevant path, the authenticated identity and its filesystem permissions. A document lock coordinates edits between clients. It cannot give an editor permission to change a file that the account may only read.'
      }
    ],
    challenge: 'A contributor opens an existing document and reads its properties. Saving the revision fails. Does the successful read establish that IIS permits the contributor to publish?',
    explanation: 'No. The successful reads establish access to the content and metadata. Locate the failed operation and status, then compare the contributor’s effective authoring rights, file permissions and lock state. Keep ordinary visitor access separate from the publishing decision.',
    reference: ['WebDAV authoring rules and HTTP authorization', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/webdav/authoringrules/']
  },
  {
    lesson: 3,
    title: 'Web Gardens & Shared State',
    lead: 'Use worker process IDs to distinguish steady parallel processing from a brief overlap during recycling.',
    sections: [
      {
        title: 'Count workers over time',
        body: 'The processModel setting maxProcesses usually defaults to one. A value greater than one allows multiple workers in a pool on the same server, a design called a web garden. Zero has a special meaning on systems with non-uniform memory access (NUMA). IIS uses the number of NUMA nodes to determine the worker limit. Compare several AppCmd list wp snapshots with pool settings and recycle events. A brief overlap during replacement can resemble a web garden in a single snapshot.'
      },
      {
        title: 'Track what survives replacement',
        body: 'Each worker has its own memory, including any local cache or in-process session store. Two workers can therefore disagree about a visitor’s cart. Even with a single worker, an overlapped recycle lets an old process finish active requests while a replacement starts with fresh memory. Store required session data in a shared service supported by the application. In a lab, compare the cart’s behavior across worker IDs and after a planned recycle, using a test account and synthetic data.'
      }
    ],
    challenge: 'In a two-worker pool, a test cart appears on process 4100, disappears on 4200 and reappears on 4100. What explains the pattern, and what would you predict after both workers recycle?',
    explanation: 'The pattern suggests the cart lives only in process 4100. Worker 4200 has no copy. Once both original workers exit, a cart kept solely in their memory is lost. Confirm where the application stores its session, then repeat the test with a shared store to verify continuity.',
    reference: ['Worker limits and the IIS process model', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel']
  }
]
