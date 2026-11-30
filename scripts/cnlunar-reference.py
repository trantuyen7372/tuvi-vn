"""Offline reference runner. Vendored upstream is unmodified; no network or installs."""
import datetime
import json
import pathlib
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'vendor' / 'cnlunar'))
from cnlunar import Lunar

rows = []
for date in json.load(sys.stdin):
    try:
        # Vietnam noon = 13:00 Hong Kong. Upstream accepts naive HK wall time.
        dt = datetime.datetime.strptime(date, '%Y-%m-%d').replace(hour=13)
        modes = {}
        for mode in ('8char', 'cnlunar'):
            day = Lunar(dt, godType=mode)
            modes[mode] = {
                'lunar': [day.lunarYear, day.lunarMonth, day.lunarDay, day.isLunarLeapMonth],
                'dayPillar': day.day8Char, 'monthPillar': day.month8Char,
                'ruleMonthBranch': '子丑寅卯辰巳午未申酉戌亥'[(day.lunarMonth + 1) % 12] if mode == 'cnlunar' else day.month8Char[1],
                'yi': sorted(day.goodThing), 'ji': sorted(day.badThing),
                'level': day.todayLevel, 'policy': day.thingLevelName,
            }
        rows.append({'date': date, 'modes': modes})
    except (ValueError, IndexError, KeyError, AttributeError) as error:
        rows.append({'date': date, 'error': type(error).__name__ + ': ' + str(error)})
json.dump(rows, sys.stdout, ensure_ascii=False)
