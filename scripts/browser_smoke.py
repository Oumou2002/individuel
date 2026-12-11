"""Browser acceptance against disposable CI Keycloak and PostgreSQL."""
import os
from pathlib import Path
import re
from playwright.sync_api import sync_playwright, expect


def login(browser, username, password, viewport=None):
    context = browser.new_context(ignore_https_errors=True, viewport=viewport)
    page = context.new_page()
    page.goto("https://localhost:8443")
    page.get_by_role("button", name="Connexion", exact=True).click()
    page.locator("#username").fill(username)
    page.locator("#password").fill(password)
    page.locator("#kc-login").click()
    expect(page.get_by_role("button", name="Déconnexion")).to_be_visible(timeout=30000)
    return context, page


def main():
    if os.getenv("GITHUB_ACTIONS") != "true":
        raise RuntimeError("Only for the disposable CI environment")
    password = (Path(os.environ["RUNNER_TEMP"]) / "lab-browser-password").read_text()
    Path("evidence").mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        a, page = login(browser, "buyer-a", password)
        page.goto("https://localhost:8443/boutique")
        page.get_by_role("button", name=re.compile("Ajouter ")).first.click()
        page.get_by_role("link", name="Voir le panier").click()
        page.get_by_role("button", name="Continuer vers la commande").click()
        page.get_by_role("button", name="Valider la commande (simulation)").click()
        expect(page.get_by_role("heading", name="Merci pour votre commande !")).to_be_visible()
        page.screenshot(path="evidence/browser-01-commande.png", full_page=True)
        page.get_by_role("button", name="Déconnexion").click()
        expect(page.get_by_role("button", name="Connexion", exact=True)).to_be_visible()
        a.close()

        b, page = login(browser, "buyer-b", password, {"width": 390, "height": 844})
        page.get_by_role("button", name="Menu", exact=True).click()
        page.get_by_role("navigation", name="Navigation principale").get_by_role("link", name="Mes commandes").click()
        expect(page.get_by_text("Aucune commande.")).to_be_visible()
        expect(page.get_by_role("link", name="Gestion", exact=True)).to_have_count(0)
        page.goto("https://localhost:8443/")
        expect(page.get_by_role("heading", level=1)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.screenshot(path="evidence/browser-04-mobile.png", full_page=True)
        b.close()

        manager, page = login(browser, "manager-ci", password)
        page.goto("https://localhost:8443/gestion/commandes")
        for label in ("En préparation", "Expédiée", "Livrée"):
            page.get_by_role("button", name=f"Passer à : {label}").click()
        expect(page.get_by_role("article").get_by_role("list", name="Suivi de la commande").locator("[aria-current=step]")).to_contain_text("Livrée")
        page.screenshot(path="evidence/browser-02-gestion.png", full_page=True)
        manager.close()

        a, page = login(browser, "buyer-a", password)
        page.goto("https://localhost:8443/compte/commandes")
        expect(page.get_by_role("heading", name=re.compile("Commande n°"))).to_be_visible()
        expect(page.get_by_role("article").get_by_role("list", name="Suivi de la commande").locator("[aria-current=step]")).to_contain_text("Livrée")
        page.screenshot(path="evidence/browser-03-suivi.png", full_page=True)
        page.goto("https://localhost:8443/")
        expect(page.locator(".hero-art")).to_be_visible()
        assert page.locator(".hero-art").evaluate("(img) => img.complete && img.naturalWidth > 0")
        page.screenshot(path="evidence/browser-05-accueil.png", full_page=True)
        a.close()
        browser.close()
    print("Browser acceptance: OIDC, checkout, isolation, tracking and mobile navigation passed.")


if __name__ == "__main__":
    main()
