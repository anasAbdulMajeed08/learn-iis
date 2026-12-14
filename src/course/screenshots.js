// Unmodified Microsoft Learn captures. The lesson number refers to the first module listed.
// Source versions vary. Captions describe the pictured example, not recommended defaults.
export default [
  {
    "id": "server",
    "file": "./iis/server.png",
    "title": "IIS Manager at server scope",
    "caption": "Start at the selected computer in Connections. The center shows server features such as Server Certificates. The Actions pane on the right manages the entire server.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis/_static/image3.png",
    "modules": [
      1,
      8
    ],
    "lesson": 1
  },
  {
    "id": "features",
    "file": "./iis/features.png",
    "title": "Site home in Features View",
    "caption": "Follow the address bar to Default Web Site. The highlighted Default Document icon opens a feature for this site. On the right, Bindings and Browse belong to the selected site.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/defaultdocument/files/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/defaultdocument/files/index/_static/image1.png",
    "modules": [
      1,
      5
    ],
    "lesson": 4
  },
  {
    "id": "version",
    "file": "./iis/version.png",
    "title": "Inspect the HTTP protocol version",
    "caption": "In Logging, Select Fields opens the W3C field list. The highlighted cs-version field records the protocol version for each logged request.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis/_static/image1.png",
    "modules": [
      1,
      10
    ],
    "lesson": 3
  },
  {
    "id": "roles",
    "file": "./iis/roles.png",
    "title": "Select role services",
    "caption": "Expand Security in the Windows Server roles wizard. Windows Authentication is a separate role service. Installing it makes it available for configuration in IIS Manager.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/windowsauthentication/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/windowsauthentication/index/_static/image1.png",
    "modules": [
      2,
      7
    ],
    "lesson": 2
  },
  {
    "id": "add-site",
    "file": "./iis/add-site.png",
    "title": "Add a website",
    "caption": "Find the site name, application pool and physical directory. The binding below controls where requests arrive. For the local Beacon exercise, use 127.0.0.1 and port 8088 instead of the sample values.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/index/_static/image1.png",
    "modules": [
      2,
      3
    ],
    "lesson": 4
  },
  {
    "id": "init",
    "file": "./iis/init.png",
    "title": "Find an application’s pool",
    "caption": "The selected appinit application sits inside Default Web Site. Its Advanced Settings show the pool, physical path and virtual path together. Compare these three values.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-application-initialization",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-application-initialization/_static/image2.png",
    "modules": [
      3,
      4
    ],
    "lesson": 1
  },
  {
    "id": "bindings",
    "file": "./iis/bindings.png",
    "title": "Read the site bindings",
    "caption": "This site accepts HTTP on port 80 with no required host name. The asterisk in the IP column represents All Unassigned. Use Add to inspect the fields for another binding.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding/_static/image1.png",
    "modules": [
      3,
      8
    ],
    "lesson": 2
  },
  {
    "id": "add-binding",
    "file": "./iis/add-binding.png",
    "title": "Add an HTTP binding",
    "caption": "The protocol, address and port come first. A host name can distinguish sites on a shared address and port. Client-side name resolution is a separate step.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding/_static/image3.png",
    "modules": [
      3
    ],
    "lesson": 3
  },
  {
    "id": "sni",
    "file": "./iis/sni.jpg",
    "title": "Create an HTTPS site with SNI",
    "caption": "The example selects HTTPS on port 443. Compare the host name and certificate selection, then locate Require Server Name Indication below the host field.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-server-name-indication-sni-ssl-scalability",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-server-name-indication-sni-ssl-scalability/_static/image1.jpg",
    "modules": [
      3,
      8
    ],
    "lesson": 4
  },
  {
    "id": "pools",
    "file": "./iis/pools.png",
    "title": "Application Pools",
    "caption": "Select a pool to see its status and pipeline mode. The Actions pane now offers Recycle and Advanced Settings for that pool. A started pool may still be waiting for its first request.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel/_static/image1.png",
    "modules": [
      4,
      1
    ],
    "lesson": 1
  },
  {
    "id": "identity",
    "file": "./iis/identity.jpg",
    "title": "Worker process identity",
    "caption": "In Advanced Settings, look under Process Model. ApplicationPoolIdentity gives this pool its own virtual account. The pool name at the top identifies which account to check on disk.",
    "source": "https://learn.microsoft.com/en-us/iis/manage/configuring-security/application-pool-identities",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/manage/configuring-security/application-pool-identities/_static/image5.jpg",
    "modules": [
      4,
      7
    ],
    "lesson": 2
  },
  {
    "id": "idle-timeout",
    "file": "./iis/idle-timeout.png",
    "title": "Idle timeout behavior",
    "caption": "The timeout determines how long the worker can stay idle. The action below it determines whether IIS terminates or suspends the worker on supported systems.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel/_static/image7.png",
    "modules": [
      4
    ],
    "lesson": 3
  },
  {
    "id": "recycling",
    "file": "./iis/recycling.png",
    "title": "Recycling conditions",
    "caption": "The schedule in this example requests a recycle at 3 AM. Compare the unchecked interval, request-count and memory triggers before interpreting an unexpected worker restart.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/recycling/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/recycling/index/_static/image3.png",
    "modules": [
      4
    ],
    "lesson": 3
  },
  {
    "id": "config-editor",
    "file": "./iis/config-editor.png",
    "title": "Configuration Editor",
    "caption": "Read the section selector and the deepest configuration path first. Here the editor shows server-level HTTP compression settings and their effective values.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/httpcompression/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/httpcompression/index/_static/image17.png",
    "modules": [
      5,
      11,
      2
    ],
    "lesson": 1
  },
  {
    "id": "add-default",
    "file": "./iis/add-default.png",
    "title": "Add a default document",
    "caption": "Adding home.html registers a candidate file name. Check the ordered list after adding it, then verify the file exists in the directory served by the site.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/defaultdocument/files/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/defaultdocument/files/index/_static/image3.png",
    "modules": [
      5,
      2
    ],
    "lesson": 2
  },
  {
    "id": "delegation",
    "file": "./iis/delegation.jpg",
    "title": "Feature Delegation",
    "caption": "Compare the Read Only and Read/Write entries. The server administrator can inspect which features are editable below server scope and access Custom Site Delegation on the right.",
    "source": "https://learn.microsoft.com/en-us/iis/manage/managing-your-configuration-settings/an-overview-of-feature-delegation-in-iis",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/manage/managing-your-configuration-settings/an-overview-of-feature-delegation-in-iis/_static/image3.jpg",
    "modules": [
      5
    ],
    "lesson": 3
  },
  {
    "id": "handlers",
    "file": "./iis/handlers.png",
    "title": "Locate Handler Mappings",
    "caption": "Handler Mappings is selected in the site’s feature grid. Open it to find which component is assigned to a request path and HTTP method.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/handlers/add",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/handlers/add/_static/image1.png",
    "modules": [
      6
    ],
    "lesson": 2
  },
  {
    "id": "mime-types",
    "file": "./iis/mime-types.png",
    "title": "Static file MIME mappings",
    "caption": "Match the file extension in the first column to the media type in the second. The Entry Type column shows which mappings were inherited from higher levels.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/mimemap",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/mimemap/_static/image3.png",
    "modules": [
      6,
      10
    ],
    "lesson": 3
  },
  {
    "id": "auth",
    "file": "./iis/auth.png",
    "title": "Authentication methods",
    "caption": "Read each method’s Status column. Windows Authentication is selected and disabled in this example. The Actions pane offers Enable for the selected row.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/windowsauthentication/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/windowsauthentication/index/_static/image9.png",
    "modules": [
      7
    ],
    "lesson": 1
  },
  {
    "id": "deny-rule",
    "file": "./iis/deny-rule.png",
    "title": "Scope an authorization rule",
    "caption": "The dialog title says Deny. The selected audience is all users, and the checked verbs field limits this example to GET, HEAD and POST. Inspect both dimensions when reading a rule.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authorization/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authorization/index/_static/image11.png",
    "modules": [
      7
    ],
    "lesson": 2
  },
  {
    "id": "anonymous",
    "file": "./iis/anonymous.png",
    "title": "Anonymous user identity",
    "caption": "This setting uses the pool account for anonymous access. Check it before investigating file permissions, since a specific user can also be selected.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/anonymousauthentication/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/anonymousauthentication/_static/image3.png",
    "modules": [
      7,
      4
    ],
    "lesson": 3
  },
  {
    "id": "filtering",
    "file": "./iis/filtering.png",
    "title": "Request Filtering",
    "caption": "The File Name Extensions tab lists rules at the selected site. In this example, entries with Allowed set to False are blocked. Other request checks have separate tabs.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/requestfiltering/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/requestfiltering/index/_static/image11.png",
    "modules": [
      7,
      6
    ],
    "lesson": 4
  },
  {
    "id": "ssl-bind",
    "file": "./iis/ssl-bind.png",
    "title": "Choose the HTTPS certificate",
    "caption": "Read the layered windows from back to front. Start with Bindings on the right, choose Add in Site Bindings, then find HTTPS and the certificate selector in the foreground.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-10/http2-on-iis/_static/image5.png",
    "modules": [
      8,
      3
    ],
    "lesson": 2
  },
  {
    "id": "certificates",
    "file": "./iis/certificates.png",
    "title": "Server Certificates inventory",
    "caption": "Look for the issued-to and issued-by columns. Use the certificate details to verify the identity and validity dates, then confirm which certificate the site binding presents.",
    "source": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-85/certificate-rebind-in-iis85",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-85/certificate-rebind-in-iis85/_static/image1.png",
    "modules": [
      8
    ],
    "lesson": 4
  },
  {
    "id": "rewrite-home",
    "file": "./iis/rewrite-home.png",
    "title": "Open URL Rewrite",
    "caption": "The server has the URL Rewrite extension installed. Select Default Web Site in Connections and locate the highlighted URL Rewrite icon in the IIS group.",
    "source": "https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing/_static/image13.png",
    "modules": [
      9
    ],
    "lesson": 1
  },
  {
    "id": "rule",
    "file": "./iis/rule.jpg",
    "title": "Read an inbound rewrite",
    "caption": "Compare the capture groups in Pattern with the {R:1} and {R:2} references in the destination. Append query string is checked in this example.",
    "source": "https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/creating-rewrite-rules-for-the-url-rewrite-module",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/creating-rewrite-rules-for-the-url-rewrite-module/_static/image9.jpg",
    "modules": [
      9
    ],
    "lesson": 1
  },
  {
    "id": "logging-site",
    "file": "./iis/logging-site.png",
    "title": "Configure site logging",
    "caption": "The breadcrumb identifies Default Web Site. This example writes W3C logs to the displayed directory. Notice the separate choice of log file or event tracing destination.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/index/_static/image7.png",
    "modules": [
      10
    ],
    "lesson": 1
  },
  {
    "id": "w3c",
    "file": "./iis/w3c.png",
    "title": "Distinguish W3C status fields",
    "caption": "Locate sc-status, sc-substatus and sc-win32-status. They are separate fields. Check the actual log header for their order before interpreting a failure.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/index/_static/image5.png",
    "modules": [
      10
    ],
    "lesson": 2
  },
  {
    "id": "trace-condition",
    "file": "./iis/trace-condition.png",
    "title": "Set a failed request trace condition",
    "caption": "The rule targets 404.2 responses. The duration and event severity conditions are unchecked. Narrow conditions make the resulting traces easier to review.",
    "source": "https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/troubleshoot-failed-requests-using-tracing-in-iis-85",
    "imageUrl": "https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/media/troubleshoot-failed-requests-using-tracing-in-iis-85/add-frtr-define-trace-conditions.png",
    "modules": [
      10
    ],
    "lesson": 3
  },
  {
    "id": "compression",
    "file": "./iis/compression.png",
    "title": "Static and dynamic compression",
    "caption": "The checkboxes control two different content paths. The alert on the right highlights the CPU cost of dynamic compression. Measure that cost alongside bandwidth savings.",
    "source": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/httpcompression/",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/configuration/system.webserver/httpcompression/index/_static/image11.png",
    "modules": [
      11
    ],
    "lesson": 3
  },
  {
    "id": "monitoring",
    "file": "./iis/monitoring.jpg",
    "title": "Monitor a server farm",
    "caption": "Application Request Routing lists two nodes here. Compare availability with health and request counts to see whether each server can receive traffic and is actually being used.",
    "source": "https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/http-load-balancing-using-application-request-routing",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/http-load-balancing-using-application-request-routing/_static/image7.jpg",
    "modules": [
      11,
      9
    ],
    "lesson": 4
  },
  {
    "id": "export",
    "file": "./iis/export.jpg",
    "title": "Web Deploy actions",
    "caption": "The application is selected under Default Web Site. The Deploy group on the right shows import and export actions supplied by the Web Deploy integration.",
    "source": "https://learn.microsoft.com/en-us/iis/publish/using-web-deploy/export-a-package-through-iis-manager",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/publish/using-web-deploy/export-a-package-through-iis-manager/_static/image1.jpg",
    "modules": [
      12,
      3
    ],
    "lesson": 3
  },
  {
    "id": "package",
    "file": "./iis/package.jpg",
    "title": "Inspect the package contents",
    "caption": "Expand the tree to see the application definition and file-system content separately. Review these components before assuming a package covers everything needed for recovery.",
    "source": "https://learn.microsoft.com/en-us/iis/publish/using-web-deploy/export-a-package-through-iis-manager",
    "imageUrl": "https://learn.microsoft.com/en-us/iis/publish/using-web-deploy/export-a-package-through-iis-manager/_static/image3.jpg",
    "modules": [
      12
    ],
    "lesson": 3
  }
]
