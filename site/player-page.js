// What the website changes in the player's page: its title and share card, a logo that leads
// home, and site/player.js at the end of the app.
export function player(html,tail){
  const swap=(a,b)=>{if(html.split(a).length!==2)throw Error('Expected one '+a.slice(0,60));html=html.replace(a,()=>b);};
  swap('<title>Evoframe · Evolution simulator</title>',`<title>Evoframe player</title>
<meta name="description" content="Write a scenario and watch it play out in 3D. The Evoframe player runs in your browser and needs no account.">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="canonical" href="https://evoframe.invalid/play/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Evoframe">
<meta property="og:title" content="A world is waiting for you in Evoframe">
<meta property="og:description" content="Open the player and watch this scenario play out, round by round.">
<meta property="og:url" content="https://evoframe.invalid/play/">
<meta property="og:image" content="https://evoframe.invalid/media/share.jpg">
<meta name="twitter:card" content="summary_large_image">`);
  swap('</style>\n</head>','\na.brand{color:inherit;text-decoration:none}\n@view-transition{navigation:auto}\n</style>\n</head>');
  swap('<body>','<body data-site="true">');
  const a=html.indexOf('<div class="brand">'),b=html.indexOf('</div>',a);if(a<0)throw Error('No logo');
  html=html.slice(0,a)+'<a class="brand" href="../" title="About Evoframe">'+html.slice(a+19,b)+'</a>'+html.slice(b+6);
  const end='requestAnimationFrame(tick);\n\nreturn {};})();',i=html.lastIndexOf(end);if(i<0)throw Error('No end of the app');
  return html.slice(0,i)+tail+html.slice(i);
}
