#!/bin/sh
# Run before every push: gives all files a new version number, so open pages update themselves.
cd "$(dirname "$0")"; v=$(( $(sed 's/[^0-9]//g' version.json) + 1 )); echo "{\"v\":$v}" > version.json
sed -i -E "s/(src|href)=\"([a-z0-9-]+\.(js|css))(\?v=[0-9]+)?\"/\1=\"\2?v=$v\"/g" index.html hard.html privacy.html whats-new.html; echo "version $v"
