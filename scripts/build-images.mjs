// image-candidates 의 원본을 같은 틀로 잘라 public/assets/speaki/<표정>.webp 로 만든다.
import sharp from 'sharp';
const FACES = {
  teary: 5, laugh: 6, plead: 7, proud: 8, content: 9, happy: 10, annoyed: 11, shout: 12, sob: 13,
  sobjoy: 14, evil: 15, cold: 16, ouch: 17, worry: 18, calm: 19, dread: 20, shock: 21, blank: 22,
  drool: 23, delight: 24, moved: 25, dumb: 27, sigh: 28, stunned: 29, shake: 30, squeeze: 31,
};
const src = n => `image-candidates/speaki Source (${n}).png`;
const { info } = await sharp(src(5)).trim().toBuffer({ resolveWithObject: true });
const box = { left: -info.trimOffsetLeft, top: -info.trimOffsetTop, width: info.width, height: info.height };
await Promise.all(Object.entries(FACES).map(([name, n]) =>
  sharp(src(n)).extract(box).resize({ height: 960 }).webp({ quality: 86 }).toFile(`public/assets/speaki/${name}.webp`)));
await sharp(src(5)).extract({ left: box.left + 480, top: box.top + 330, width: 640, height: 640 }).resize(96).png().toFile('public/favicon.png');
console.log(box);
