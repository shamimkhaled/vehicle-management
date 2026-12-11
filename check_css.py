import urllib.request
import re

try:
    with urllib.request.urlopen("http://127.0.0.1:3001/") as response:
        html = response.read().decode("utf-8")
        print("HTML length:", len(html))
        # Find all link tags
        links = re.findall(r"<link[^>]+>", html)
        for l in links:
            if "stylesheet" in l:
                print("Found stylesheet tag:", l)
                m = re.search(r'href="([^"]+)"', l)
                if not m:
                    m = re.search(r"href='([^']+)'", l)
                if m:
                    href = m.group(1)
                    css_url = f"http://127.0.0.1:3001{href}" if href.startswith("/") else href
                    try:
                        with urllib.request.urlopen(css_url) as c_resp:
                            c_data = c_resp.read().decode("utf-8")
                            print(f"{href} length: {len(c_data)}")
                            print("CSS sample:\n", c_data[:500])
                    except Exception as ce:
                        print("Failed to fetch CSS:", ce)
        # Also check style tags
        style_tags = re.findall(r"<style[^>]*>(.*?)</style>", html, re.DOTALL)
        print("Found style tags count:", len(style_tags))
        for idx, st in enumerate(style_tags):
            print(f"Style tag {idx} length: {len(st)}")
            print(st[:200])
except Exception as e:
    print("Error:", e)
