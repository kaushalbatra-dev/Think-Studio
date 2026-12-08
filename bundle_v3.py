"""Builds Think-Studio-v3.html: one self-contained file from v3/ (CSS, JS and logos inlined)."""
import base64, os
root = os.path.dirname(os.path.abspath(__file__))
d = os.path.join(root, "v3")
html = open(os.path.join(d, "index.html")).read()
css = open(os.path.join(d, "style.css")).read()
js = open(os.path.join(d, "app.js")).read()
def uri(name):
    b = base64.b64encode(open(os.path.join(d, "assets", name), "rb").read()).decode()
    return "data:image/svg+xml;base64," + b
html = html.replace('<link rel="stylesheet" href="style.css" />', "<style>\n" + css + "\n</style>")
html = html.replace('<script src="app.js"></script>', "<script>\n" + js + "\n</script>")
html = html.replace("assets/logo-gradient.svg", uri("logo-gradient.svg")).replace("assets/logo-white.svg", uri("logo-white.svg"))
assert "assets/" not in html and 'href="style.css"' not in html
out = os.path.join(root, "Think-Studio-v3.html")
open(out, "w").write(html)
print(out, len(html))
