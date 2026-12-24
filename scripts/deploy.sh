#!/bin/sh
# 이 컴퓨터에서 만든 dist를 Vercel에 올린다. 음성은 git에 없어서 GitHub 자동 배포로는 빠진다.
set -e
cd "$(dirname "$0")/.."
ls public/assets/voice/*.mp3 > /dev/null || { echo '음성 파일이 없어요. public/assets/voice를 먼저 채워주세요.'; exit 1; }
npm test > /dev/null || { echo '테스트가 깨졌어요. npm test로 확인해주세요.'; exit 1; }
npm run check
npm run build
export npm_config_cache="$PWD/.cache/npm" VERCEL_ORG_ID=team_2ao1P0aiFNwr112FkMvs6dWZ VERCEL_PROJECT_ID=prj_VvKvXhULhXIL2X9SEAYIsfan5GvX
npx --yes vercel@latest deploy --cwd dist --prod --yes
