// Готовит папку www: копирует игру и кладёт библиотеки и модель локально (работает без интернета).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const www = path.join(root, 'www');
const vendor = path.join(www, 'vendor');
const model = path.join(vendor, 'model');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(model, { recursive: true });

const nm = (p) => path.join(root, 'node_modules', p);
fs.copyFileSync(nm('@tensorflow/tfjs/dist/tf.min.js'), path.join(vendor, 'tf.min.js'));
fs.copyFileSync(nm('@tensorflow-models/coco-ssd/dist/coco-ssd.min.js'), path.join(vendor, 'coco-ssd.min.js'));

// Веса модели lite_mobilenet_v2 (то же, что coco-ssd берёт по умолчанию)
const BASE = 'https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2';
const get = (url, out) => execSync(`curl -fsSL --retry 5 --retry-delay 3 -o "${out}" "${url}"`, { stdio: 'inherit' });
const mj = path.join(model, 'model.json');
get(`${BASE}/model.json`, mj);
const json = JSON.parse(fs.readFileSync(mj, 'utf8'));
for (const grp of json.weightsManifest) for (const f of grp.paths) get(`${BASE}/${f}`, path.join(model, f));

let html = fs.readFileSync(path.join(root, '..', 'index.html'), 'utf8');
const rep = (re, to, what) => { if (!re.test(html)) throw new Error('Не найдено в index.html: ' + what); html = html.replace(re, to); };
rep(/const TF_URL\s*=\s*'[^']*'/, "const TF_URL='vendor/tf.min.js'", 'TF_URL');
rep(/const COCO_URL\s*=\s*'[^']*'/, "const COCO_URL='vendor/coco-ssd.min.js'", 'COCO_URL');
rep(/cocoSsd\.load\(\{\s*base:\s*'lite_mobilenet_v2'\s*\}\)/, "cocoSsd.load({base:'lite_mobilenet_v2',modelUrl:'vendor/model/model.json'})", 'cocoSsd.load');
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('www готов:', fs.readdirSync(model).length, 'файлов модели');
