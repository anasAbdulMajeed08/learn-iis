import {beacon,firstSite,folder,loopback} from '../manager/engine.js'

export const publishSteps=[
  {
    screen:'WEB01 Home',title:'Find the sites on WEB01',
    instruction:'In the Connections pane, select Sites under WEB01.',
    why:'The item you select sets the scope of the center pane and Actions. At server level, changes can affect multiple sites. The Sites list shows which endpoints are already in use.',
    ubuntu:'You might start by listing the virtual hosts enabled on your VPS.',
    hint:'Select the yellow Sites folder beneath Application Pools in the left tree.',
    success:'Default Web Site is already listening on port 80. Leave it running.'
  },
  {
    screen:'Sites',title:'Add a second website',
    instruction:'Under Actions, choose Add Website… to create a separate site for Beacon.',
    why:'A site connects one or more network bindings to a root application and its content folder. Creating a second site lets the original welcome page keep its address.',
    ubuntu:'This is like adding a second nginx server block alongside the default one.',
    hint:'Look for the globe with a plus sign in Actions, on the right or below the list.',
    success:'The Add Website dialog collects the site name, folder and first binding.'
  },
  {
    screen:'Add Website',title:'Configure Beacon',
    instruction:'Enter Beacon for Site name and '+folder+' for Physical path. Keep http, choose '+loopback+' and set Port to 8088 or another lab port from 1024 to 65535. Leave Host name blank, keep Start Website immediately checked and select OK.',
    why:'The pool name follows the site name here. The loopback address keeps this test on WEB01. An empty host field allows requests on this endpoint without a specific host name.',
    ubuntu:'Physical path plays the role of nginx root. The IP and port work like listen. The site name is a label in Manager, separate from server_name.',
    hint:'Fill the highlighted field first. The … button can pick the content folder. Replace port 80 and keep the generated Beacon pool.',
    success:'IIS created the Beacon site and application pool. Check the new site in the list.'
  },
  {
    screen:'Sites',title:'Check the running site',
    instruction:'Find Beacon in the list. Confirm its status is Started and select the Beacon row.',
    why:'Started means the site is enabled. Check its binding carefully. You still need an HTTP request to verify that the worker can read and serve a file.',
    ubuntu:'A running nginx service is one check. A request to the correct virtual host is a separate check.',
    hint:'Select the Beacon row in the center, below Default Web Site. Notice the different port numbers.',
    success:'You are now working at Beacon scope. The settings in the center belong to this site.'
  },
  {
    screen:'Beacon Home',title:'Switch to Content View',
    instruction:'Choose Content View at the bottom of the center pane.',
    why:'Features View displays configuration. Content View lists files and folders at the selected location so you can confirm where the site points.',
    ubuntu:'Think of moving from your nginx configuration to ls in the directory named by root.',
    hint:'Find the folder tab next to Features View at the bottom of Beacon Home.',
    success:'These are the files in '+folder+'.'
  },
  {
    screen:'Beacon · Content View',title:'Identify the landing page',
    instruction:'Select index.html in the file list. This is the page you expect when a visitor requests the root URL.',
    why:'For a directory request, Default Document checks configured names in order. This site has index.html and no earlier matching file. A direct request for a filename skips that lookup.',
    ubuntu:'The nginx index directive also chooses a filename for a directory request.',
    hint:'Choose the exact filename index.html. The .css file supplies styles, and web.config holds configuration.',
    success:'The file is present. A request to the root will now test default document selection.'
  },
  {
    screen:'Beacon · Content View',title:'Open Edge on WEB01',
    instruction:'Select Microsoft Edge on the Windows taskbar. You will type the site address in a new tab.',
    why:'A browser on WEB01 can reach its loopback binding. A browser on your own computer would connect to your own loopback address instead.',
    ubuntu:'This is like testing from a shell on the VPS itself before testing external access.',
    hint:'Use the blue and green swirl on the bottom taskbar. Browse on a selected file would open that file directly.',
    success:'The browser is open on WEB01. Use the address and port that you configured for Beacon.'
  }
]

// These are constraints of the guided exercise. Other IIS sites can use other values.
export function publishIssue(form){
  if(form.name.trim().toLowerCase()===firstSite.toLowerCase())return ['name','Default Web Site is already in use. Give the new site its own name, Beacon.']
  if(form.name.trim().toLowerCase()!==beacon.toLowerCase())return ['name','Enter Beacon as the site name. The network address belongs in Binding.']
  if(form.path.trim().replace(/\\$/,'').toLowerCase()!==folder.toLowerCase())return ['path','Use '+folder+' as the folder. Leave index.html out of the path.']
  if(form.type!=='http')return ['type','Choose http for this first local test. HTTPS requires a certificate and a secure binding.']
  if(form.ip!==loopback)return ['ip','Choose '+loopback+' to limit this lab binding to WEB01 itself.']
  if(form.port.trim()==='80')return ['port','The default site already uses port 80. Give Beacon a separate port such as 8088 for this exercise.']
  if(!/^\d{1,5}$/.test(form.port.trim())||+form.port<1024||+form.port>65535)return ['port','Use a whole number from 1024 to 65535 in this lab. Try 8088.']
  if(form.host.trim())return ['host','Clear Host name. This exercise reaches the site using its IP address and port.']
  if(!form.start)return ['start','Check Start Website immediately so you can test Beacon without starting it manually.']
  return null
}
