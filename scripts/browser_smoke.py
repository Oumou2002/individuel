"""Browser acceptance against disposable CI Keycloak and PostgreSQL."""
import os
from pathlib import Path
import re

from playwright.sync_api import sync_playwright, expect


def login(browser, username, password):
    context = browser.new_context(ignore_https_errors=True)
    page = context.new_page()
    page.goto("https://localhost:8443")
    page.wait_for_load_state("networkidle")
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
        page.get_by_role("button", name="Ajouter").first.click()
        expect(page.get_by_role("button", name="Valider la commande (simulation)")).to_be_enabled()
        page.get_by_role("button", name="Valider la commande (simulation)").click()
        expect(page.get_by_text(re.compile(r"Commande n°\d+ confirmée"))).to_be_visible()
        expect(page.get_by_text("Votre panier est vide.")).to_be_visible()
        page.locator("#commandes").scroll_into_view_if_needed()
        page.screenshot(path="evidence/browser-01-commande.png")
        page.get_by_role("button", name="Déconnexion").click()
        expect(page.get_by_role("button", name="Connexion", exact=True)).to_be_visible()
        a.close()

        b, page = login(browser, "buyer-b", password)
        expect(page.get_by_text("Aucune commande.")).to_be_visible()
        expect(page.locator("#gestion-commandes")).to_have_count(0)
        b.close()

        manager, page = login(browser, "manager-ci", password)
        for label in ("En préparation", "Expédiée", "Livrée"):
            page.get_by_role("button", name=f"Passer à : {label}").click()
        expect(page.locator("#gestion-commandes").get_by_text(re.compile("Livrée"))).to_be_visible()
        page.locator("#gestion-commandes").scroll_into_view_if_needed()
        page.screenshot(path="evidence/browser-02-gestion.png")
        manager.close()

        a, page = login(browser, "buyer-a", password)
        expect(page.locator("#commandes").get_by_text(re.compile("Livrée"))).to_be_visible()
        page.locator("#commandes").scroll_into_view_if_needed()
        page.screenshot(path="evidence/browser-03-suivi.png")
        a.close()
        browser.close()
    print("Browser acceptance: real OIDC, checkout, isolation and status tracking passed.")


if __name__ == "__main__":
    main()
