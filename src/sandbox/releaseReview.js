export const reviews = [
  {
    id:'publish', title:'Deploy an ASP.NET Core app',
    question:'IIS serves static pages. What does a fresh server need to run your ASP.NET Core web app?',
    options:[
      'Copy the project source into the site folder.',
      'Install the .NET Hosting Bundle and deploy the published app.',
      'Install the .NET runtime and copy only the wwwroot folder.'
    ],
    answer:1,
    explain:'The Hosting Bundle adds the runtime and IIS module for ASP.NET Core. Run dotnet publish on your build machine and copy the output, including web.config, to the site’s physical path.',
    link:'https://learn.microsoft.com/en-us/aspnet/core/tutorials/publish-to-iis',
    label:'Publish an ASP.NET Core app to IIS'
  },
  {
    id:'permissions', title:'Limit file access',
    question:'Your app only needs to save reports. Which folder permissions should its pool identity have?',
    options:[
      'Full control of the entire site.',
      'Write access to every app’s reports folder.',
      'Read and execute the app, with writes limited to its reports folder.'
    ],
    answer:2,
    explain:'Think of the pool identity as a Linux service account. For a pool named Reports, grant IIS AppPool\\Reports write access only to its private output folder outside the public site.',
    link:'https://learn.microsoft.com/en-us/iis/manage/configuring-security/ensure-security-isolation-for-web-sites',
    label:'Isolate IIS sites with folder permissions'
  },
  {
    id:'rollback', title:'Recover a failed release',
    question:'After a code-only update, health checks fail on the first server. The previous build is available. What should you do?',
    options:[
      'Pause the rollout, check logs, restore the last working build and verify recovery.',
      'Finish the rollout before investigating the errors.',
      'Restart the app pool and continue as soon as it says Started.'
    ],
    answer:0,
    explain:'Keep a versioned copy of each release and rehearse rollback. Check a real user action and monitor error rates before resuming, because a running pool alone cannot prove the app works.',
    link:'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments',
    label:'Plan and monitor safe deployments'
  }
]
