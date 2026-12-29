#!/usr/bin/env node
'use strict';
// Regenerate the initial HTML after changing recipe data, image sizes or renderer.
// No package installation required. Runtime fetch still picks up updated JSON if
// this build step was missed, rather than ever hiding a newly added recipe.
const fs = require('node:fs');
const path = require('node:path');
const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {buildHome}=require('./app-v5.js');
const {markup,fingerprint}=buildHome(JSON.parse(read('recipes.json')),JSON.parse(read('photo-sizes.json')));
const output=read('index.html');
const start='<!-- generated-home:start -->',end='<!-- generated-home:end -->';
if(!output.includes(start)||!output.includes(end))throw new Error('Missing home generation markers');
const updated=output.replace(/data-snapshot="[^"]*"/,'data-snapshot="'+fingerprint+'"')
 .replace(/<!-- generated-home:start -->[\s\S]*?<!-- generated-home:end -->/,()=>start+'\n'+markup+'\n'+end);
fs.writeFileSync(path.join(root,'index.html'),updated);
console.log('Built recipe index snapshot '+fingerprint);
