#!/bin/bash
# Build + déploiement de l'interface LEER UAM
set -o pipefail
cd ~/dspace-angular-dspace-8.3
pm2 stop dspace-ui
sudo systemctl stop tomcat10 solr 2>/dev/null
NODE_OPTIONS=--max-old-space-size=4096 yarn build:prod 2>&1 | tee /tmp/build.log | tail -3
OK=$?
# Service worker "kill switch" : désinstalle l'ancien SW chez les visiteurs
cp node_modules/@angular/service-worker/safety-worker.js dist/browser/ngsw-worker.js 2>/dev/null
sudo systemctl start solr tomcat10 2>/dev/null
if [ $OK -ne 0 ] || grep -q "error TS\|ERROR in\|Error:" /tmp/build.log || [ ! -f dist/browser/index.html ]; then
  echo "BUILD EN ERREUR : voir /tmp/build.log (interface non relancée)"; exit 1
fi
sleep 60
pm2 start dspace-ui && pm2 save
echo "Déploiement terminé"
