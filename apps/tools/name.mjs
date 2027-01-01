// Gives your copy of the apps a name of its own, because Apple lets only one person use each: node apps/tools/name.mjs com.yourname.dresscode
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = resolve(dirname(fileURLToPath(import.meta.url)), '..'), yours = process.argv[2];
if (!/^[a-z][a-z0-9-]*(\.[a-z0-9-]+){2,}$/i.test(yours ?? '')) { console.log('Type a name with at least three parts, like com.yourname.dresscode'); process.exit(1); }
const project = join(here, 'DressCodeForSafari.xcodeproj/project.pbxproj'), now = readFileSync(project, 'utf8').match(/PRODUCT_BUNDLE_IDENTIFIER = ([\w.-]+)\.extension;/)[1], mac = readFileSync(project, 'utf8').match(/PRODUCT_BUNDLE_IDENTIFIER = ([\w.-]+\.mac);/)[1];
const files = [project, ...readdirSync(here).filter(f => /\.(entitlements|plist)$/.test(f)).map(f => join(here, f)), ...['App', 'Extension', 'Shared', 'Mac'].flatMap(d => readdirSync(join(here, d)).filter(f => /\.(swift|js|json)$/.test(f)).map(f => join(here, d, f)))];
let n = 0;
for (const f of files) { const was = readFileSync(f, 'utf8'), is = was.replaceAll(mac, '\0').replaceAll(now, yours).replaceAll('\0', yours + '.mac'); if (is !== was) { writeFileSync(f, is); n++; } }
console.log(`Your copy is called ${yours} now, in ${n} files. Next: open it in Xcode and choose your team under Signing & Capabilities.`);
