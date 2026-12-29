# bake every piece (about a minute each on four cores): PY=<python with bpy> bash all.sh [names]
cd "$(dirname "$0")"; for n in ${@:-nose pendant pillar portal bogie wheel bench korajin cyanide machines goal-hogs silent-night-shift gear-a gear-b gear-c zap-n-clancy strays}; do ${PY:-python3} parts.py $n 2>&1 | grep "BAKED\|Error"; done
