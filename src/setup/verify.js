import {loopback,beacon} from '../manager/engine.js'

export function verificationSteps(port){
  const root='http://'+loopback+':'+port+'/'
  return [
    {
      screen:'Microsoft Edge',title:'Visit your new binding',
      instruction:'Type '+root+' into the address bar on WEB01 and press Enter. Look for the Beacon name on the page.',
      why:'127.0.0.1 means this server. HTTP normally uses port 80. Include the port you gave Beacon so the request goes to your new site.',
      ubuntu:'You could test the same loopback address with curl inside an SSH session on your VPS.',
      hint:'Select the bar at the top. Use http, two forward slashes after the colon, the IP and your port. Select the arrow to send the request.',
      success:'Beacon answered on port '+port+'. IIS found index.html for the root path.',
      url:root
    },
    {
      screen:'Beacon',title:'Inspect the live page',
      instruction:'Check that the page says Beacon. Select the simulated Inspect shortcut next to the address bar, or right-click the page and choose Inspect.',
      why:'A different website on WEB01 could also return a successful status. Check the page you received, then inspect the HTTP exchange in Edge Developer Tools.',
      ubuntu:'Like inspecting HTML with curl, this checks what a client actually received from your server.',
      hint:'Look for the pointer inside a dotted square beside the address bar. On a real desktop, right-click an empty part of the page and choose Inspect.',
      success:'DevTools opened. Elements shows the page structure. The Network tool records the requests behind it.'
    },
    {
      screen:'Edge DevTools',title:'Record a fresh request',
      instruction:'Select Network in the bottom panel. Then select the circular Refresh arrow beside the address bar to request the page again.',
      why:'When recording begins, earlier requests may be missing from the list. Refresh while Network is open to capture a new request.',
      ubuntu:'This is like starting tail -f on an access log and then making a fresh request. Here you see the client’s side of the exchange.',
      hint:'Click Network first. Refresh is the circular arrow above the site, beside the URL.',
      success:'Network captured the main document and its stylesheet. Each resource has its own HTTP result.',
      url:root
    },
    {
      screen:'Network',title:'Find the HTML request',
      instruction:'Select the Network row with Type set to document. Compare it with the request for app.css.',
      why:'The first request asked for the root path. IIS selected the default document internally. The address bar can still show a trailing slash.',
      ubuntu:'A request for / can serve index.html through the nginx index directive without changing the address.',
      hint:'Look under Type and select the first row. The stylesheet controls page appearance.',
      success:'The Headers view shows the request URL, method, HTTP status and response headers.'
    },
    {
      screen:'Network · Headers',title:'Check the response type',
      instruction:'Confirm the request used GET and the status is 200 OK. Select the response header that identifies this document as HTML.',
      why:'HTTP status tells you whether the request succeeded. Content-Type tells the browser how to interpret the response body.',
      ubuntu:'curl -i includes response headers with the body. Look for the media type you expected from nginx or Apache.',
      hint:'Under Response Headers, select Content-Type. Its value should be text/html.',
      success:'The response is HTML. Next, keep the binding intact and change only the requested file.'
    },
    {
      screen:'Microsoft Edge',title:'Request a missing file',
      instruction:'Enter '+root+'missing.html in the address bar and press Enter. This deliberate 404 is part of the test.',
      why:'A server can be reachable even if the requested file is missing. Changing just the path lets you test this separately from the port and site.',
      ubuntu:'This is like requesting a filename that does not exist under your nginx document root.',
      hint:'Keep the IP and port. Append missing.html after the final slash.',
      success:'The browser received 404 Not Found. IIS handled the request and returned an error response.',
      url:root+'missing.html'
    },
    {
      screen:'IIS detailed error',title:'Locate the failed lookup',
      instruction:'In Detailed Error Information, select the line that shows where IIS tried to find the file on disk.',
      why:'On this server, the local detailed error shows the physical path and handler. Public visitors should see a generic error. Here the file lookup failed with 404.0.',
      ubuntu:'Compare the requested URL with the filesystem path in an nginx error log to find a missing static file.',
      hint:'Choose Physical Path. That line starts with a Windows drive letter and ends in missing.html.',
      success:'The lookup used the correct Beacon folder. The file name was wrong.'
    },
    {
      screen:'Microsoft Edge',title:'Recover the working page',
      instruction:'Replace missing.html with index.html and submit '+root+'index.html in the address bar.',
      why:'An explicit filename goes straight to the file lookup. You can compare this with the root request, which relied on default document selection.',
      ubuntu:'This is the same file you would test with curl after correcting a broken link on your VPS.',
      hint:'Select the address bar, use the original binding and end the URL with /index.html.',
      success:'Beacon is back. The corrected path returned the page without changing any server settings.',
      url:root+'index.html'
    },
    {
      screen:'Network · Recovery',title:'Verify the recovery',
      instruction:'Check that Beacon is visible again. In Network, select the successful document request for index.html to finish.',
      why:'This verifies local HTTP on WEB01, including the binding, application pool and static file. A visitor on another computer would need a reachable binding and separate testing.',
      ubuntu:'A loopback test on a VPS also checks only the local service. Public DNS and external connectivity are separate checks.',
      hint:'Choose the row with Name index.html, Status 200 and Type document.',
      success:'You verified the local site, reproduced a 404, traced the missing file and confirmed the repair.'
    }
  ]
}

// One local setup exercise. The resolver decides what actually came back.
export function checkVisit(result,url){
  if(!result.url)return 'Enter a web address, such as '+url+'. Leave out the Windows folder path.'
  if(!result.http)return result.message+' Try '+url
  if(result.site!==beacon)return 'You reached '+(result.site||'a different listener')+' on port '+result.port+'. Try the Beacon binding at '+url
  if(result.url!==url)return 'Beacon returned '+result.http+' for '+result.path+'. Use the test address '+url
  if(url.endsWith('/missing.html'))return result.status==='404 Not Found'?'':'Check the simulated folder. This test expects a missing file.'
  return result.file==='index.html'&&result.http==='200 OK'?'':'Beacon did not serve index.html. '+(result.hint||result.message)
}
