"""Switch a built activity to Completion Code v2 (Google Classroom era).

Usage: python3 tools/patch_codev2.py path/to/activity.html [...]
- Injects tools/codev2.js in <head> and makes the engine's makeCode use it.
- Changes the finish-screen wording from Classwork to Google Classroom.
Run it on every NEW activity (she is done with Classwork as of 12-21-2026).
Do NOT run it on activities already used with Classwork.
Grade Tracker (Apps Script) checks v2 codes with the same secret.
"""
import pathlib, sys
JS = (pathlib.Path(__file__).parent / 'codev2.js').read_text()
A = 'function makeCode(name,color,score){'
HOOK = 'if(window.makeCodeV2)return window.makeCodeV2(name,score,A.key);'
REPS = [('return to the Classwork tab, and PASTE it in the box.', 'go back to Google Classroom, PASTE it in the answer box, and click Turn in.'),
        ('I will return to the Classwork tab and PASTE it in the box.', 'I will PASTE it in the answer box in Google Classroom and click Turn in.'),
        ('go back to the Classwork tab, and paste your code', 'go back to Google Classroom, paste your code in the answer box, and click Turn in')]
ROOT = pathlib.Path(__file__).resolve().parent.parent
def act_id(p):
    # '4-1/v2/modeling3' : the page's path in the repo without .html (Grade Tracker reads it from the link)
    return str(p.resolve().relative_to(ROOT)).replace('\\', '/')[:-5]
for f in sys.argv[1:]:
    p = pathlib.Path(f); s = p.read_text()
    block = '<script>\nwindow.CODE_ACT=' + repr(act_id(p)) + ';\n' + JS + '</script>\n'
    if 'makeCodeV2=function' in s:
        i = s.index('<script>\n'); i = s.rfind('<script>', 0, s.index('window.makeCodeV2=function'))
        j = s.index('</script>\n', i) + len('</script>\n')
        s = s[:i] + block + s[j:]; p.write_text(s); print('v2 refreshed:', f, act_id(p)); continue
    assert s.count(A) == 1, 'makeCode not found once in ' + f
    s = s.replace(A, A + HOOK)
    for a, b in REPS: s = s.replace(a, b)
    s = s.replace('</head>', block + '</head>', 1)
    p.write_text(s); print('v2:', f, '| Classwork mentions left:', s.count('Classwork'))
