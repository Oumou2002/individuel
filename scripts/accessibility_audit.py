"""Report automated WCAG checks on real pages. Not a complete RGAA audit."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def main():
    source = Path(sys.argv[1]).read_text(encoding="utf-8")
    evidence = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for width, height in ((1440, 900), (390, 844)):
            page = browser.new_page(ignore_https_errors=True, viewport={"width": width, "height": height})
            for path in ("/", "/boutique", "/produits/1", "/panier"):
                page.goto("https://localhost:8443" + path)
                expect(page.locator("main")).to_be_visible()
                expect(page.locator("header").get_by_role("button", name="Connexion", exact=True)).to_be_enabled(timeout=30000)
                expect(page.get_by_role("heading", level=1)).to_be_visible()
                if path in ("/", "/boutique"):
                    expect(page.locator(".product-card").first).to_be_visible()
                if path == "/":
                    page.keyboard.press("Tab")
                    expect(page.get_by_role("link", name="Aller au contenu")).to_be_focused()
                    page.keyboard.press("Enter")
                    expect(page.locator("#main-content")).to_be_focused()
                page.evaluate(source)
                result = page.evaluate("async () => await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa']}})")
                violations = [{"id": item["id"], "impact": item["impact"], "description": item["description"],
                               "targets": [node["target"] for node in item["nodes"]]} for item in result["violations"]]
                evidence.append({"path": path, "width": width, "violations": violations, "passes": len(result["passes"])})
                print(f"{width}px {path}: {len(violations)} rules with violations")
            page.close()
        browser.close()
    Path("evidence").mkdir(exist_ok=True)
    Path("evidence/accessibility.json").write_text(json.dumps(evidence, indent=2, ensure_ascii=False))
    # Findings are reported for triage; keyboard and navigation assertions are blocking.


if __name__ == "__main__":
    main()
