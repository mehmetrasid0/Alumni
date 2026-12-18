# Dışarıdan gelen dosyalar

| Dosya | Kaynak | Lisans |
| :-- | :-- | :-- |
| `three-0.187.0/three.min.js` | [three.js](https://threejs.org) 0.187.0 (npm `three@0.187.0`). Yalnızca ana sayfadaki sahnenin kullandığı sınıfları içerir, esbuild ile küçültüldü. | MIT (`three-0.187.0/LICENSE`) |
| `../data/land-dots.bin` | [Natural Earth](https://www.naturalearthdata.com) 1:110m kara sınırları (npm `world-atlas`). Karaların üstüne düşen 5.580 nokta, Int16 çiftleri: boylam × 100, enlem × 100. | Kamu malı |

Beyazıt Kapısı, kule, güvercinler ve küre `js/gate-scene.js` içinde kodla çizilir. Dışarıdan alınmış 3B model yoktur.

Yeni bir three.js sınıfı gerekirse dosyayı yeniden üretin:

```
npm i three@0.187.0 esbuild
echo "export { Scene, Mesh /* ... */ } from 'three';" > entry.js
npx esbuild entry.js --bundle --format=esm --minify --outfile=three.min.js
```
