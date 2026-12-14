export default [
  {
    lesson: 4,
    title: 'Shared Configuration',
    lead: 'Follow a single configuration change across several IIS servers and identify what each server still needs locally.',
    sections: [
      {
        title: 'Trace the files each node reads',
        body: 'Imagine Beacon running on WEB01 and WEB02. With Shared Configuration, each server’s local redirection.config points to a common location for applicationHost.config and administration.config. A site or pool change there can affect both nodes. Each machine still needs compatible IIS features, module binaries, configuration schemas and application runtimes. Verify those dependencies and the availability of the content paths on every node before introducing settings that rely on them.',
      },
      {
        title: 'Protect the keys and the recovery path',
        body: 'IIS can encrypt sensitive settings such as a custom pool account’s password. The Shared Configuration export includes protected encryption keys in configEncKey.key. Each participating server needs the corresponding keys to read encrypted values. Limit access to the export, protect its password separately and restrict writes to the shared configuration. In a recovery rehearsal, verify that a replacement node can reach the share, load the configuration and start the affected application before it receives traffic.',
      },
    ],
    challenge: 'Both nodes display the new site. Only WEB02 reports an unrecognized configuration section after a module rollout. What would you compare first?',
    explanation: 'Compare the module installation, version and configuration schema on WEB02 with WEB01. Reading the same site definition shows the shared settings are visible. It does not establish that each node understands the module’s section. A decryption error would instead point toward key availability.',
    reference: ['Shared Configuration in IIS', 'https://learn.microsoft.com/en-us/iis/web-hosting/configuring-servers-in-the-windows-web-platform/shared-configuration_211'],
  },
  {
    lesson: 2,
    title: 'PHP through FastCGI',
    lead: 'Trace a PHP request across the boundary between an IIS worker and a reusable PHP process.',
    sections: [
      {
        title: 'Find the two kinds of worker',
        body: 'For a typical PHP site, a handler mapping for *.php selects FastCgiModule in w3wp.exe. The mapping identifies a script processor such as php-cgi.exe. IIS matches that executable path and its arguments to a FastCGI application definition. The module sends the request to a PHP process and returns its output through IIS. FastCGI can reuse that process for later requests, saving the cost of starting a fresh interpreter every time.',
      },
      {
        title: 'Distinguish concurrency from lifetime',
        body: 'The FastCGI setting maxInstances controls how many PHP processes the FastCGI pool can run. The setting instanceMaxRequests controls how many requests an individual process can handle before IIS recycles it. PHP has a related lifetime setting, PHP_FCGI_MAX_REQUESTS. Compare both values when investigating unexpected process turnover. In a lab, record the w3wp.exe and php-cgi.exe process IDs during repeated requests. An interpreter can restart while the IIS worker continues serving other traffic.',
      },
    ],
    challenge: 'The IIS worker keeps its process ID while PHP processes change IDs after a similar number of requests. Which settings would help explain this?',
    explanation: 'Compare instanceMaxRequests with PHP_FCGI_MAX_REQUESTS and the requests handled by each interpreter. A repeating count suggests a process lifetime limit. Check error records too, since a new process ID alone cannot distinguish a planned recycle from a crash.',
    reference: ['FastCGI application settings', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/fastcgi/application/'],
  },
  {
    lesson: 1,
    title: 'Kerberos and the second hop',
    lead: 'Discover why a successful Windows sign-in at IIS can still leave a remote report unavailable.',
    sections: [
      {
        title: 'Identify the first exchange',
        body: 'When IIS offers Negotiate, a compatible client can use Kerberos or, where policy allows, NTLM. Kerberos uses a service ticket. A service principal name (SPN), such as HTTP/beacon.example.test, identifies the service for which the client requests that ticket. The domain associates the SPN with a service identity. An alias can therefore affect authentication even when DNS and IIS bindings work. A Negotiate header alone leaves the actual protocol uncertain.',
      },
      {
        title: 'Name the identity on each connection',
        body: 'The browser authenticates to IIS on the first hop. An application connecting to a remote service creates a second hop. Decide whether that service should see the application’s identity or the individual user. NTLM alone cannot delegate the user’s credentials to another server. Kerberos constrained delegation can allow an approved front end to act for the user at specific backend services. Have the identity administrator review that trust boundary and the expected service identities.',
      },
    ],
    challenge: 'A user can sign in through a new site alias, but the backend denies a report that requires the user’s own identity. Does the successful sign-in prove both hops used Kerberos?',
    explanation: 'No. Confirm the protocol used on the first hop, the alias’s expected SPN ownership and the identity the backend actually received. Even a valid Kerberos ticket for the website establishes only the first exchange. Delegation policy and backend authorization remain separate checks.',
    reference: ['Kerberos constrained delegation overview', 'https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-constrained-delegation-overview'],
  },
  {
    lesson: 2,
    title: 'Centralized Certificate Store',
    lead: 'See how IIS can select a certificate by hostname across a farm and why a valid certificate can still be hard to find.',
    sections: [
      {
        title: 'Follow the hostname to a file',
        body: 'With the Centralized Certificate Store feature and a corresponding HTTPS binding, IIS can look up a certificate file by hostname. For an SNI request to reports.example.test, the expected exact-name file is reports.example.test.pfx. A wildcard certificate for *.example.test follows the naming convention _.example.test.pfx. The filename guides selection. The client still verifies the certificate’s permitted names, validity and trust chain. Renaming a file cannot add a DNS identity to its certificate.',
      },
      {
        title: 'Verify every consumer of the store',
        body: 'A PFX can contain private key material, so keep the store restricted. The dedicated account IIS uses to read the store should have only the access it needs. Share access and the password protecting a PFX serve different purposes. During renewal, check the hostname mapping, the replacement certificate and its key protection. After deployment, verify the certificate actually presented by each TLS endpoint using a fresh connection for the intended hostname.',
      },
    ],
    challenge: 'One certificate covers both reports.example.test and charts.example.test. The store contains only reports.example.test.pfx and has no wildcard file. Why might the second hostname fail?',
    explanation: 'IIS looks for a matching file for the requested name. A certificate can cover both names while the store provides a matching filename for only one. Verify the expected charts.example.test.pfx entry through the managed certificate deployment process, then test both names independently.',
    reference: ['Centralized SSL certificate support in IIS', 'https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-centralized-ssl-certificate-support-ssl-scalability-and-manageability'],
  },
]
